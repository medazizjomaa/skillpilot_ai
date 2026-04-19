module.exports = (err, req, res, next) => {
  console.error(err); // log complet en serveur uniquement

  // Erreur métier connue (ex: "Email déjà utilisé")
  if (err.isOperational) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  // Erreur SQL dupliquée
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'Cette valeur existe déjà' });
  }

  // Erreur inconnue → ne pas exposer les détails
  res.status(500).json({ message: 'Erreur interne du serveur' });
};