#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
import uuid

class AgentverseAPITester:
    def __init__(self, base_url="https://agentverse-5.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True)
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json().get('detail', '')
                    if error_detail:
                        error_msg += f" - {error_detail}"
                except:
                    pass
                self.log_test(name, False, error_msg)
                return False, {}

        except requests.exceptions.Timeout:
            self.log_test(name, False, "Request timeout (30s)")
            return False, {}
        except Exception as e:
            self.log_test(name, False, f"Request error: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration"""
        test_email = f"test_{uuid.uuid4().hex[:8]}@example.com"
        test_data = {
            "name": "Test User",
            "email": test_email,
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            return True, test_email
        return False, None

    def test_user_login(self, email):
        """Test user login"""
        login_data = {
            "email": email,
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            return True
        return False

    def test_get_user_profile(self):
        """Test get current user profile"""
        success, response = self.run_test(
            "Get User Profile",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_chat_functionality(self):
        """Test chat with all agent types"""
        agent_types = ['travel', 'career', 'study', 'task']
        conversation_ids = []
        
        for agent_type in agent_types:
            chat_data = {
                "agent_type": agent_type,
                "message": f"Hello {agent_type} agent, can you help me?",
                "conversation_id": None
            }
            
            success, response = self.run_test(
                f"Chat with {agent_type.title()} Agent",
                "POST",
                "chat",
                200,
                data=chat_data
            )
            
            if success and 'conversation_id' in response:
                conversation_ids.append(response['conversation_id'])
                
                # Test follow-up message in same conversation
                follow_up_data = {
                    "agent_type": agent_type,
                    "message": "Can you tell me more?",
                    "conversation_id": response['conversation_id']
                }
                
                self.run_test(
                    f"Follow-up Chat with {agent_type.title()} Agent",
                    "POST",
                    "chat",
                    200,
                    data=follow_up_data
                )
        
        return conversation_ids

    def test_conversation_management(self, conversation_ids):
        """Test conversation retrieval and deletion"""
        # Get all conversations
        success, response = self.run_test(
            "Get All Conversations",
            "GET",
            "conversations",
            200
        )
        
        if success and conversation_ids:
            # Get specific conversation
            conv_id = conversation_ids[0]
            self.run_test(
                "Get Specific Conversation",
                "GET",
                f"conversations/{conv_id}",
                200
            )
            
            # Delete conversation
            self.run_test(
                "Delete Conversation",
                "DELETE",
                f"conversations/{conv_id}",
                200
            )

    def test_task_management(self):
        """Test task CRUD operations"""
        # Create task
        task_data = {
            "title": "Test Task",
            "description": "This is a test task for API testing",
            "priority": "high",
            "scheduled_time": "2025-01-15T10:00:00"
        }
        
        success, response = self.run_test(
            "Create Task",
            "POST",
            "tasks",
            200,
            data=task_data
        )
        
        task_id = None
        if success and 'id' in response:
            task_id = response['id']
        
        # Get all tasks
        self.run_test(
            "Get All Tasks",
            "GET",
            "tasks",
            200
        )
        
        if task_id:
            # Update task status
            success, _ = self.run_test(
                "Update Task Status to In Progress",
                "PATCH",
                f"tasks/{task_id}?status=in_progress",
                200
            )
            
            # Update task status to completed
            self.run_test(
                "Update Task Status to Completed",
                "PATCH",
                f"tasks/{task_id}?status=completed",
                200
            )
            
            # Delete task
            self.run_test(
                "Delete Task",
                "DELETE",
                f"tasks/{task_id}",
                200
            )

    def test_invalid_requests(self):
        """Test error handling"""
        # Test invalid login
        invalid_login = {
            "email": "nonexistent@example.com",
            "password": "wrongpassword"
        }
        
        self.run_test(
            "Invalid Login (Should Fail)",
            "POST",
            "auth/login",
            401,
            data=invalid_login
        )
        
        # Test unauthorized access (without token)
        old_token = self.token
        self.token = None
        
        self.run_test(
            "Unauthorized Access (Should Fail)",
            "GET",
            "auth/me",
            401
        )
        
        self.token = old_token

    def run_all_tests(self):
        """Run comprehensive API test suite"""
        print("🚀 Starting Agentverse API Test Suite")
        print("=" * 50)
        
        # Test registration and login
        success, email = self.test_user_registration()
        if not success:
            print("❌ Registration failed, stopping tests")
            return False
            
        # Test login with registered user
        if not self.test_user_login(email):
            print("❌ Login failed, stopping tests")
            return False
            
        # Test user profile
        self.test_get_user_profile()
        
        # Test chat functionality
        conversation_ids = self.test_chat_functionality()
        
        # Test conversation management
        self.test_conversation_management(conversation_ids)
        
        # Test task management
        self.test_task_management()
        
        # Test error handling
        self.test_invalid_requests()
        
        # Print summary
        print("\n" + "=" * 50)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️  Some tests failed. Check details above.")
            return False

def main():
    """Main test execution"""
    tester = AgentverseAPITester()
    
    try:
        success = tester.run_all_tests()
        
        # Save detailed results
        results = {
            "timestamp": datetime.now().isoformat(),
            "total_tests": tester.tests_run,
            "passed_tests": tester.tests_passed,
            "success_rate": (tester.tests_passed/tester.tests_run)*100 if tester.tests_run > 0 else 0,
            "test_details": tester.test_results
        }
        
        with open('/app/backend_test_results.json', 'w') as f:
            json.dump(results, f, indent=2)
        
        return 0 if success else 1
        
    except Exception as e:
        print(f"💥 Test suite crashed: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())