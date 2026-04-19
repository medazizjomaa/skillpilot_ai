import os
import json
import re
from ai.client import get_client
from ai.prompts import quiz_prompt

def generate_quiz(project_title, tasks_completed):
    """Generate a 5-question MCQ quiz based on completed tasks"""
    client = get_client()
    
    try:
        model = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
        response = client.chat.completions.create(
            model=model,
            messages=[
                {
                    "role": "system",
                    "content": "You are a quiz generator. You ALWAYS reply with valid JSON only. No markdown, no extra text."
                },
                {
                    "role": "user",
                    "content": quiz_prompt(project_title, tasks_completed)
                }
            ],
            temperature=0.4,
            max_tokens=3000
        )
        
        raw = response.choices[0].message.content
        
        # Extract JSON from response
        match = re.search(r'\{.*\}', raw, re.DOTALL)
        if match:
            return json.loads(match.group())
            
        raise ValueError("Invalid JSON format returned by AI")
        
    except Exception as e:
        # Fallback quiz if AI fails
        return {
            "questions": [
                {
                    "id": 1,
                    "question": f"What was the main goal of the tasks you just completed for '{project_title}'?",
                    "options": {
                        "A": "To write documentation",
                        "B": "To learn the core concepts required for this step",
                        "C": "To deploy the application",
                        "D": "To delete old code"
                    },
                    "correct": "B",
                    "explanation": "These tasks were designed to teach you the foundational concepts needed before building.",
                    "difficulty": "easy"
                }
            ]
        }
