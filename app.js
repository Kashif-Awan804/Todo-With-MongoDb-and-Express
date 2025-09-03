const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
app.use(express.json());

// Direct config (env file ka use nahin)
const PORT = 3000;
const Uri = 'mongodb+srv://tewomi1618_db_user:1k4bhc3JhnI2hnDX@cluster0.fvagxwj.mongodb.net/' // yahan apna Atlas URI bhi dal sakte ho
const DB_NAME = "todo_app";

const client = new MongoClient(Uri);

let todosCollection;

async function start() {
  try {
    await client.connect();
    const db = client.db(DB_NAME);
    todosCollection = db.collection('todos');
    console.log('Connected to MongoDB:', DB_NAME);

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB', err);
    process.exit(1);
  }
}

start();

/* Create TODO */
app.post('/todos', async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title is required and must be a string' });
    }

    const todo = {
      title: title.trim(),
      description: description ? String(description).trim() : '',
      done: false,
      createdAt: new Date()
    };

    const result = await todosCollection.insertOne(todo);
    const inserted = await todosCollection.findOne({ _id: result.insertedId });
    res.status(201).json(inserted);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* Get all TODOs */
app.get('/todos', async (req, res) => {
  try {
    const cursor = todosCollection.find().sort({ createdAt: -1 });
    const list = await cursor.toArray();
    res.json(list);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* Get single TODO by id */
app.get('/todos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) return res.status(400).json({ error: 'Invalid id' });
    const doc = await todosCollection.findOne({ _id: new ObjectId(id) });
    if (!doc) return res.status(404).json({ error: 'Todo not found' });
    res.json(doc);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* Update TODO */
app.patch('/todos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) return res.status(400).json({ error: 'Invalid id' });

    const { title, description, done } = req.body;
    const update = {};
    if (title !== undefined) {
      if (typeof title !== 'string') return res.status(400).json({ error: 'title must be string' });
      update.title = title.trim();
    }
    if (description !== undefined) {
      update.description = String(description).trim();
    }
    if (done !== undefined) {
      if (typeof done !== 'boolean') return res.status(400).json({ error: 'done must be boolean' });
      update.done = done;
    }

    if (Object.keys(update).length === 0) return res.status(400).json({ error: 'No valid fields to update' });

    const result = await todosCollection.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: update },
      { returnDocument: 'after' }
    );

    if (!result.value) return res.status(404).json({ error: 'Todo not found' });
    res.json(result.value);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* Delete TODO */
app.delete('/todos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) return res.status(400).json({ error: 'Invalid id' });
    const result = await todosCollection.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 0) return res.status(404).json({ error: 'Todo not found' });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* Health route */
app.get('/', (req, res) => res.send('Todo API (Express + MongoDB native driver) running...'));
