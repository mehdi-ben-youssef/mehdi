const pool = require('./db');

async function getAllBooks() {
  const [rows] = await pool.query('SELECT * FROM books ORDER BY id');
  return rows;
}

async function getBookById(id) {
  const [rows] = await pool.query('SELECT * FROM books WHERE id = ?', [id]);
  return rows[0];
}

async function getAllMembers() {
  const [rows] = await pool.query('SELECT * FROM members ORDER BY id');
  return rows;
}

async function getAllCategories() {
  const [rows] = await pool.query('SELECT * FROM categories ORDER BY id');
  return rows;
}

async function getAllLoans() {
  const [rows] = await pool.query(`
    SELECT loans.*,
           books.title AS book_title,
           CONCAT(members.first_name, ' ', members.last_name) AS member_name
    FROM loans
    JOIN books ON books.id = loans.book_id
    JOIN members ON members.id = loans.member_id
    ORDER BY loans.id
  `);
  return rows;
}

async function createBook(book) {
  const {
    title,
    isbn = null,
    publication_year = null,
    available = true,
    category_id = null,
    author_id = null,
  } = book;
  const [result] = await pool.query(
    'INSERT INTO books (title, isbn, publication_year, available, category_id, author_id) VALUES (?, ?, ?, ?, ?, ?)',
    [title, isbn, publication_year, available, category_id, author_id],
  );
  return getBookById(result.insertId);
}

async function updateBook(id, book) {
  const {
    title,
    isbn = null,
    publication_year = null,
    available = null,
    category_id = null,
    author_id = null,
  } = book;
  const [result] = await pool.query(
    'UPDATE books SET title = ?, isbn = ?, publication_year = ?, available = ?, category_id = ?, author_id = ? WHERE id = ?',
    [title, isbn, publication_year, available, category_id, author_id, id],
  );
  return result.affectedRows;
}

async function deleteBook(id) {
  const [result] = await pool.query('DELETE FROM books WHERE id = ?', [id]);
  return result.affectedRows;
}

module.exports = {
  getAllBooks,
  getBookById,
  getAllMembers,
  getAllCategories,
  getAllLoans,
  createBook,
  updateBook,
  deleteBook,
};
