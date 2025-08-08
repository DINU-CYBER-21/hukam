/*
_____ _    _ _      _    __  __ ____  
  / ____| |  | | |    / \  |  \/  |  _ \ 
 | (___ | |  | | |   / _ \ | |\/| | | | |
  \___ \| |  | | |  / ___ \| |  | | |_| |
  ____) | |__| | |_/ /   \ \_|  |_|____/ 
 |_____/ \____/|_____/     \_\          

             S U L A - M D
*/

import express from 'express';
import bodyParser from 'body-parser';
import { fileURLToPath } from 'url';
import path from 'path';

import code from './pair.js';  // your connect route handler

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 8000;

import('events').then(events => {
    events.EventEmitter.defaultMaxListeners = 500;
});

// Middleware for parsing JSON & urlencoded form data
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve your main homepage at '/'
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'main.html'));
});

// Serve your connect message UI page at '/pair'
app.get('/pair', (req, res) => {
    res.sendFile(path.join(__dirname, 'pair.html'));
});

// Your connect logic (POST /connect) served under /code route prefix
app.use('/code', code);

app.listen(PORT, () => {
    console.log(`Powered-by-sula-md-rika-md-cyber-freedom\n\nServer running on http://localhost:${PORT}`);
});

export default app;