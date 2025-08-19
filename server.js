require('dotenv').config(); // This must be the very first line!
const express = require('express');
const app = express();
const PORT = 3000;

app.use(express.json());

const authRoutes = require('./routes/auth');

app.get('/', (req, res) => {
  res.send('Welcome to the authentication API!');
});

app.use('/auth', authRoutes);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});