import logging
import os
from logging.handlers import RotatingFileHandler
from datetime import datetime

# Build a clean logs directory in the backend folder
LOG_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "logs")
os.makedirs(LOG_DIR, exist_ok=True)

# Generate a filename like app_2026_03_03.log
LOG_FILE = os.path.join(LOG_DIR, "app.log")

def setup_logger(name: str) -> logging.Logger:
    """
    Creates a smart rotating logger for a specific module (FastAPI, Chain, ImageAgent).
    1. Writes INFO and above to the terminal (colorful, detailed).
    2. Writes DEBUG and above to a rotating file (for severe debugging later).
    """
    logger = logging.getLogger(name)
    
    # If the logger already has handlers, don't duplicate them
    if logger.handlers:
        return logger
        
    # We want to capture EVERYTHING in the file, but only INFO+ in terminal
    logger.setLevel(logging.DEBUG)

    # 1. Console Handler (What you see while coding)
    console_handler = logging.StreamHandler()
    console_handler.setLevel(logging.INFO)
    console_formatter = logging.Formatter(
        "[%(asctime)s] %(levelname)s [%(name)s]: %(message)s",
        datefmt="%H:%M:%S"
    )
    console_handler.setFormatter(console_formatter)

    # 2. File Handler (What saves to disk securely)
    # maxBytes = 5MB. backupCount=5 means it keeps 25MB total of logs, rotating automatically.
    file_handler = RotatingFileHandler(
        LOG_FILE, maxBytes=5*1024*1024, backupCount=5, encoding='utf-8'
    )
    file_handler.setLevel(logging.DEBUG)
    
    # File formatter is much more detailed than console formatter
    file_formatter = logging.Formatter(
        '{"timestamp": "%(asctime)s", "service": "%(name)s", "level": "%(levelname)s", "message": "%(message)s"}'
    )
    file_handler.setFormatter(file_formatter)

    logger.addHandler(console_handler)
    logger.addHandler(file_handler)

    return logger

# Create the global loggers immediately
api_logger = setup_logger("API")
chain_logger = setup_logger("Chain")
image_logger = setup_logger("ImageAgent")
