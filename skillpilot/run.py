from app import create_app

app = create_app()

if __name__ == "__main__":
    print("=" * 50)
    print("SkillPilot AI Server Starting...")
    print("=" * 50)
    print("Local:   http://localhost:5000")
    print("Endpoints:")
    print("   POST /api/ask       - Ask AI tutor")
    print("   POST /api/rate      - Rate GitHub project")
    print("   POST /api/linkedin  - Generate LinkedIn post")
    print("=" * 50)
    print("Make sure GROQ_API_KEY is set in .env")
    print("=" * 50)
    
    app.run(debug=True, host='0.0.0.0', port=5000)