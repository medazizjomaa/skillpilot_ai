import os
from ai.client import get_client
from ai.prompts import linkedin_prompt

def generate_linkedin_post(project_title, github_url, score, skills):
    """Generate LinkedIn post for student"""
    client = get_client()
    
    try:
        model = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
        response = client.chat.completions.create(
            model=model,
            messages=[
                {
                    "role": "system",
                    "content": "You write short, human LinkedIn posts for students sharing their projects. Be encouraging and authentic."
                },
                {
                    "role": "user",
                    "content": linkedin_prompt(project_title, github_url, score, skills)
                }
            ],
            temperature=0.8,
            max_tokens=350
        )
        
        return response.choices[0].message.content
        
    except Exception as e:
        return f"🚀 Just completed my {project_title} project!\n\nCheck it out: {github_url}\n\nScore: {score}/20\nSkills: {skills}\n\n#BuildInPublic #Coding #Learning"