import os
from ai.client import get_client
from ai.prompts import tutor_prompt

def ask_tutor(project_title, step_title, student_question):
    """Get AI response for student question"""
    client = get_client()
    
    try:
        model = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
        response = client.chat.completions.create(
            model=model,
            messages=[
                {
                    "role": "system",
                    "content": "You are SkillPilot AI, a Senior Tech Lead and world-class coding mentor. You guide students by helping them build real-world projects. Be professional, technical yet encouraging, and always prioritize clean code and Senior-level patterns."
                },
                {
                    "role": "user",
                    "content": tutor_prompt(project_title, step_title, student_question)
                }
            ],
            temperature=0.7,
            max_tokens=2500
        )
        
        return response.choices[0].message.content
        
    except Exception as e:
        return f"⚠️ AI Error: {str(e)}\n\nPlease check your GROQ_API_KEY in .env file."