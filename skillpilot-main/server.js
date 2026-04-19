require('dotenv').config();
const express     = require('express');
const cors        = require('cors');
const session     = require('express-session');
const passport    = require('./config/passport');
const helmet      = require('helmet');
const morgan      = require('morgan');
const errorHandler = require('./middleware/errorHandler');
const PasswordReset = require('./models/passwordReset.model');

const app = express();

// ✅ 1. Sécurité HTTP headers
app.use(helmet());

// ✅ 2. Logs
app.use(morgan('dev'));

// ✅ 3. CORS
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : ['http://localhost:3000'];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) callback(null, true);
    else callback(new Error(`Origine non autorisée : ${origin}`));
  },
  credentials: true,
}));

// ✅ 4. Body parser
app.use(express.json());

// ✅ 5. Session
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false },
}));

// ✅ 6. Passport
app.use(passport.initialize());
app.use(passport.session());

// ✅ 7. Routes
app.use('/api/auth',     require('./routes/auth.routes'));
app.use('/api/projects', require('./routes/project.routes'));
app.use('/api/steps',    require('./routes/step.routes'));
app.use('/api/projects', require('./routes/evaluate.routes'));
app.use('/api/chats',    require('./routes/chat.routes'));

// ✅ 8. Nettoyage tokens expirés toutes les heures
setInterval(async () => {
  await PasswordReset.deleteExpired();
  console.log('Tokens expirés nettoyés');
}, 60 * 60 * 1000);

// ✅ 9. Error handler EN DERNIER
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));