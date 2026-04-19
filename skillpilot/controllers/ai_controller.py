from flask import Blueprint, request, jsonify
from ai.services.tutor_service import ask_tutor
from ai.services.rating_service import rate_project
from ai.services.linkedin_service import generate_linkedin_post
from ai.services.quiz_service import generate_quiz

ai_bp = Blueprint('ai', __name__)

@ai_bp.route('/api/ask', methods=['POST'])
def ask():
    """Handle student questions - Just-in-Time teaching"""
    data = request.json
    
    reply = ask_tutor(
        data.get('project_title', 'Unknown Project'),
        data.get('step_title', 'Current Step'),
        data.get('message', '')
    )
    
    return jsonify({'reply': reply})


@ai_bp.route('/api/rate', methods=['POST'])
def rate():
    """Rate student's GitHub project from 1-20"""
    data = request.json
    
    result = rate_project(
        data.get('project_title', 'Unknown Project'),
        data.get('github_url', '')
    )
    
    return jsonify(result)


@ai_bp.route('/api/linkedin', methods=['POST'])
def linkedin():
    """Generate LinkedIn post for student"""
    data = request.json
    
    post = generate_linkedin_post(
        data.get('project_title', 'My Project'),
        data.get('github_url', ''),
        data.get('score', 15),
        data.get('skills', 'Coding, Problem Solving')
    )
    return jsonify({'post': post})

@ai_bp.route('/api/quiz', methods=['POST'])
def quiz():
    """Generate a quiz for completed tasks"""
    data = request.json
    
    quiz_data = generate_quiz(
        data.get('project_title', 'Unknown Project'),
        data.get('tasks_completed', [])
    )
    
    return jsonify(quiz_data)