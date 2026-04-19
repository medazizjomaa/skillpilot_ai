from flask import Flask
from flask_cors import CORS
from controllers.ai_controller import ai_bp

def create_app():
    app = Flask(__name__)
    # Allow requests from React frontend (5173) and Node.js backend (3000)
    CORS(app, origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ])
    
    # Register routes
    app.register_blueprint(ai_bp)
    
    return app