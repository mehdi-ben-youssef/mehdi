const express = require('express');
const cors = require('cors');
const {
  getAllBooks,
  getBookById,
  getAllMembers,
  getAllCategories,
  getAllLoans,
  createBook,
  updateBook,
  deleteBook,
} = require('./queries');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

function reportFailure(res, message, error) {
  console.error(`${message}:`, error);
  res.status(500).json({ error: message });
}

app.get('/api/books', async (req, res) => {
  try {
    res.json(await getAllBooks());
  } catch (error) {
    reportFailure(res, 'Failed to load books', error);
  }
});

app.get('/api/books/:id', async (req, res) => {
  try {
    const book = await getBookById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.json(book);
  } catch (error) {
    reportFailure(res, 'Failed to load the book', error);
  }
});

app.get('/api/members', async (req, res) => {
  try {
    res.json(await getAllMembers());
  } catch (error) {
    reportFailure(res, 'Failed to load members', error);
  }
});

app.get('/api/categories', async (req, res) => {
  try {
    res.json(await getAllCategories());
  } catch (error) {
    reportFailure(res, 'Failed to load categories', error);
  }
});

app.get('/api/loans', async (req, res) => {
  try {
    res.json(await getAllLoans());
  } catch (error) {
    reportFailure(res, 'Failed to load loans', error);
  }
});

app.post('/api/books', async (req, res) => {
  if (typeof req.body?.title !== 'string' || req.body.title.trim() === '') {
    return res.status(400).json({ error: 'Title is required' });
  }
  try {
    const book = await createBook({
      ...req.body,
      title: req.body.title.trim(),
    });
    res.status(201).json(book);
  } catch (error) {
    reportFailure(res, 'Failed to create the book', error);
  }
});

app.put('/api/books/:id', async (req, res) => {
  if (typeof req.body?.title !== 'string' || req.body.title.trim() === '') {
    return res.status(400).json({ error: 'Title is required' });
  }
  try {
    const updatedRows = await updateBook(req.params.id, {
      ...req.body,
      title: req.body.title.trim(),
    });
    if (updatedRows === 0) {
      const currentBook = await getBookById(req.params.id);
      if (!currentBook) {
        return res.status(404).json({ error: 'Book not found' });
      }
      return res.json(currentBook);
    }

    const book = await getBookById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.json(book);
  } catch (error) {
    reportFailure(res, 'Failed to update the book', error);
  }
});

app.delete('/api/books/:id', async (req, res) => {
  try {
    const deleted = await deleteBook(req.params.id);
    if (deleted === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.status(204).end();
  } catch (error) {
    reportFailure(res, 'Failed to delete the book', error);
  }
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
