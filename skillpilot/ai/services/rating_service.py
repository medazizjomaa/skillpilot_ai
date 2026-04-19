import os
import json
import re
import urllib.request
from ai.client import get_client
from ai.prompts import rating_prompt

def fetch_github_code(url):
    """Fetch main files from a public GitHub repo using raw content URLs"""
    try:
        # Match https://github.com/owner/repo
        match = re.search(r'github\.com/([^/]+)/([^/]+)', url)
        if not match:
            return "Invalid GitHub URL"
        
        owner, repo = match.groups()
        repo = repo.replace('.git', '')
        
        # Files to try and fetch (prioritized)
        files_to_try = [
            'README.md', 'index.js', 'app.js', 'main.js', 'app.py', 'main.py', 
            'index.html', 'style.css', 'script.js'
        ]
        
        code_summary = ""
        found_any = False
        
        # We try 'main' then 'master' branches
        for branch in ['main', 'master']:
            if found_any: break
            for filename in files_to_try:
                raw_url = f"https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{filename}"
                try:
                    # Set a timeout for the request
                    with urllib.request.urlopen(raw_url, timeout=5) as response:
                        content = response.read().decode('utf-8')
                        code_summary += f"\n\n--- FILE: {filename} ---\n{content[:1500]}" # Capture first 1500 chars
                        found_any = True
                except:
                    continue
        
        return code_summary if found_any else "Error: Could not find any main project files (README, index.js, app.py, etc.) in the root directory."
    except Exception as e:
        return f"Error fetching code: {str(e)}"

def rate_project(project_title, github_url):
    """Rate student project from 1-20 by reading their actual code"""
    client = get_client()
    
    # 1. Fetch the actual code from GitHub
    code_content = fetch_github_code(github_url)
    
    if "Error" in code_content or "Invalid" in code_content:
        return {
            "score": 0,
            "label": "Invalid Submission",
            "positives": [],
            "improvements": ["Provide a valid, public GitHub repository URL"],
            "summary": f"Could not review: {code_content}"
        }
    
    try:
        model = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
        response = client.chat.completions.create(
            model=model,
            messages=[
                {
                    "role": "system",
                    "content": "You are a professional Senior Tech Lead evaluating a project. You MUST analyze the code provided and verify it matches the topic. Reply ONLY with valid JSON."
                },
                {
                    "role": "user",
                    "content": rating_prompt(project_title, github_url, code_content)
                }
            ],
            temperature=0.2,
            max_tokens=800
        )
        
        raw = response.choices[0].message.content
        match = re.search(r'\{.*\}', raw, re.DOTALL)
        if match:
            return json.loads(match.group())
        
        # Fallback if AI fails to give valid JSON
        return {
            "score": 5,
            "label": "Review failed",
            "positives": ["Project URL received"],
            "improvements": ["Ensure your code is in the root directory and public"],
            "summary": "AI could not parse the project structure correctly."
        }
        
    except Exception as e:
        return {
            "score": 0,
            "label": "Error",
            "positives": [],
            "improvements": ["Check your internet connection", "Ensure the repo is public"],
            "summary": f"Review Error: {str(e)}"
        }