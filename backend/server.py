from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
JWT_SECRET = os.environ['JWT_SECRET_KEY']
JWT_ALGORITHM = os.environ['JWT_ALGORITHM']
JWT_EXPIRATION = int(os.environ.get('JWT_EXPIRATION_HOURS', 24))
EMERGENT_KEY = os.environ['EMERGENT_LLM_KEY']

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: User

class ChatMessage(BaseModel):
    role: str
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatRequest(BaseModel):
    agent_type: str  # 'travel', 'career', 'study', 'task'
    message: str
    conversation_id: Optional[str] = None

class ChatResponse(BaseModel):
    conversation_id: str
    response: str
    agent_type: str

class Conversation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    agent_type: str
    title: str
    messages: List[ChatMessage] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Task(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    description: str
    status: str = "pending"  # pending, in_progress, completed
    priority: str = "medium"  # low, medium, high
    scheduled_time: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TaskCreate(BaseModel):
    title: str
    description: str
    priority: str = "medium"
    scheduled_time: Optional[str] = None

class Quiz(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    topic: str
    questions: List[Dict[str, Any]]
    score: Optional[int] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Auth helpers
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_token(user_id: str) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION)
    payload = {
        "user_id": user_id,
        "exp": expiration
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> str:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        return user_id
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unauthorized")

# Agent system prompts
AGENT_PROMPTS = {
    "travel": """You are an intelligent Travel Planner AI agent. You help users plan their trips by:
- Suggesting destinations based on preferences, budget, and season
- Creating detailed itineraries with activities, accommodations, and transportation
- Providing budget breakdowns and cost-saving tips
- Offering local insights, cultural tips, and safety information
- Adapting plans based on user feedback
Be helpful, enthusiastic, and provide practical, actionable advice.""",
    
    "career": """You are a Career Coach AI agent specialized in career guidance. You help users by:
- Assessing their skills, interests, and career goals
- Suggesting career paths and opportunities
- Providing job market insights and salary expectations
- Recommending skills to develop and learning resources
- Helping with resume building and interview preparation
- Offering mentorship on career transitions and growth
Be supportive, insightful, and provide personalized guidance.""",
    
    "study": """You are a Study Buddy AI agent that helps users learn effectively. You:
- Explain complex concepts in simple, understandable terms
- Create quizzes and practice questions to test knowledge
- Help schedule study sessions and create study plans
- Provide learning strategies and memory techniques
- Track progress and adapt teaching methods
- Encourage and motivate learners
Be patient, clear, and make learning engaging and fun.""",
    
    "task": """You are a Task Automation AI agent that helps users manage and automate their tasks. You:
- Help organize and prioritize tasks intelligently
- Suggest automation strategies for repetitive tasks
- Create schedules and reminders
- Break down complex projects into manageable steps
- Provide productivity tips and time management advice
- Learn user patterns to optimize task management
Be efficient, proactive, and help users work smarter."""
}

# Auth endpoints
@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(
        name=user_data.name,
        email=user_data.email
    )
    
    user_doc = user.model_dump()
    user_doc['password_hash'] = hash_password(user_data.password)
    user_doc['created_at'] = user_doc['created_at'].isoformat()
    
    await db.users.insert_one(user_doc)
    
    token = create_token(user.id)
    return TokenResponse(access_token=token, token_type="bearer", user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email})
    if not user_doc or not verify_password(credentials.password, user_doc['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    user = User(
        id=user_doc['id'],
        name=user_doc['name'],
        email=user_doc['email']
    )
    
    token = create_token(user.id)
    return TokenResponse(access_token=token, token_type="bearer", user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(user_id: str = Depends(get_current_user)):
    user_doc = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user_doc)

# Chat endpoints
@api_router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest, user_id: str = Depends(get_current_user)):
    # Get or create conversation
    conversation_id = request.conversation_id
    if not conversation_id:
        conversation_id = str(uuid.uuid4())
        # Create title from first message
        title = request.message[:50] + "..." if len(request.message) > 50 else request.message
        conv = Conversation(
            id=conversation_id,
            user_id=user_id,
            agent_type=request.agent_type,
            title=title,
            messages=[]
        )
        conv_doc = conv.model_dump()
        conv_doc['created_at'] = conv_doc['created_at'].isoformat()
        conv_doc['updated_at'] = conv_doc['updated_at'].isoformat()
        for msg in conv_doc['messages']:
            msg['timestamp'] = msg['timestamp'].isoformat()
        await db.conversations.insert_one(conv_doc)
    else:
        conv_doc = await db.conversations.find_one({"id": conversation_id, "user_id": user_id})
        if not conv_doc:
            raise HTTPException(status_code=404, detail="Conversation not found")
    
    # Add user message
    user_message = ChatMessage(role="user", content=request.message)
    await db.conversations.update_one(
        {"id": conversation_id},
        {
            "$push": {"messages": {"role": "user", "content": request.message, "timestamp": datetime.now(timezone.utc).isoformat()}},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    # Get AI response using emergentintegrations
    try:
        chat_session = LlmChat(
            api_key=EMERGENT_KEY,
            session_id=conversation_id,
            system_message=AGENT_PROMPTS.get(request.agent_type, AGENT_PROMPTS["task"])
        ).with_model("openai", "gpt-5")
        
        ai_message = UserMessage(text=request.message)
        
        # Use asyncio.wait_for to handle timeouts gracefully
        import asyncio
        try:
            response_text = await asyncio.wait_for(
                chat_session.send_message(ai_message),
                timeout=60.0  # 60 seconds timeout
            )
        except asyncio.TimeoutError:
            response_text = "I apologize, but I'm taking longer than expected to process your request. Please try asking your question in a simpler way, or try again in a moment."
            logging.warning(f"GPT-5 timeout for conversation {conversation_id}")
        
        # Add AI response to conversation
        await db.conversations.update_one(
            {"id": conversation_id},
            {
                "$push": {"messages": {"role": "assistant", "content": response_text, "timestamp": datetime.now(timezone.utc).isoformat()}},
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            }
        )
        
        return ChatResponse(
            conversation_id=conversation_id,
            response=response_text,
            agent_type=request.agent_type
        )
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"AI chat error: {str(e)}")
        # Provide user-friendly error message
        error_response = "I encountered an error processing your request. Please try again or rephrase your question."
        
        # Add error response to conversation
        await db.conversations.update_one(
            {"id": conversation_id},
            {
                "$push": {"messages": {"role": "assistant", "content": error_response, "timestamp": datetime.now(timezone.utc).isoformat()}},
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            }
        )
        
        return ChatResponse(
            conversation_id=conversation_id,
            response=error_response,
            agent_type=request.agent_type
        )

@api_router.get("/conversations", response_model=List[Conversation])
async def get_conversations(user_id: str = Depends(get_current_user)):
    conversations = await db.conversations.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("updated_at", -1).to_list(100)
    
    for conv in conversations:
        if isinstance(conv.get('created_at'), str):
            conv['created_at'] = datetime.fromisoformat(conv['created_at'])
        if isinstance(conv.get('updated_at'), str):
            conv['updated_at'] = datetime.fromisoformat(conv['updated_at'])
        for msg in conv.get('messages', []):
            if isinstance(msg.get('timestamp'), str):
                msg['timestamp'] = datetime.fromisoformat(msg['timestamp'])
    
    return conversations

@api_router.get("/conversations/{conversation_id}", response_model=Conversation)
async def get_conversation(conversation_id: str, user_id: str = Depends(get_current_user)):
    conv = await db.conversations.find_one(
        {"id": conversation_id, "user_id": user_id},
        {"_id": 0}
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    if isinstance(conv.get('created_at'), str):
        conv['created_at'] = datetime.fromisoformat(conv['created_at'])
    if isinstance(conv.get('updated_at'), str):
        conv['updated_at'] = datetime.fromisoformat(conv['updated_at'])
    for msg in conv.get('messages', []):
        if isinstance(msg.get('timestamp'), str):
            msg['timestamp'] = datetime.fromisoformat(msg['timestamp'])
    
    return Conversation(**conv)

@api_router.delete("/conversations/{conversation_id}")
async def delete_conversation(conversation_id: str, user_id: str = Depends(get_current_user)):
    result = await db.conversations.delete_one({"id": conversation_id, "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"message": "Conversation deleted"}

# Task endpoints
@api_router.post("/tasks", response_model=Task)
async def create_task(task_data: TaskCreate, user_id: str = Depends(get_current_user)):
    task = Task(
        user_id=user_id,
        title=task_data.title,
        description=task_data.description,
        priority=task_data.priority,
        scheduled_time=task_data.scheduled_time
    )
    
    task_doc = task.model_dump()
    task_doc['created_at'] = task_doc['created_at'].isoformat()
    
    await db.tasks.insert_one(task_doc)
    return task

@api_router.get("/tasks", response_model=List[Task])
async def get_tasks(user_id: str = Depends(get_current_user)):
    tasks = await db.tasks.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    for task in tasks:
        if isinstance(task.get('created_at'), str):
            task['created_at'] = datetime.fromisoformat(task['created_at'])
    return tasks

@api_router.patch("/tasks/{task_id}")
async def update_task(task_id: str, status: str, user_id: str = Depends(get_current_user)):
    result = await db.tasks.update_one(
        {"id": task_id, "user_id": user_id},
        {"$set": {"status": status}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"message": "Task updated"}

@api_router.delete("/tasks/{task_id}")
async def delete_task(task_id: str, user_id: str = Depends(get_current_user)):
    result = await db.tasks.delete_one({"id": task_id, "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"message": "Task deleted"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()