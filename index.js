const express = require('express');
const session = require('express-session');
const path = require('path');
const store = require('./models/store');

const app = express();
const PORT = 3000;

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'mini-social-secret',
  resave: false,
  saveUninitialized: false
}));

// Make current user available in all views
app.use((req, res, next) => {
  if (req.session.userId) {
    res.locals.currentUser = store.findUserById(req.session.userId);
  } else {
    res.locals.currentUser = null;
  }
  next();
});

// Auth middleware
function requireLogin(req, res, next) {
  if (!req.session.userId) return res.redirect('/login');
  next();
}

// ---------- AUTH ROUTES ----------

app.get('/register', (req, res) => {
  res.render('register', { error: null });
});

app.post('/register', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.render('register', { error: 'Username and password required' });
  }
  if (store.findUserByUsername(username)) {
    return res.render('register', { error: 'Username already taken' });
  }
  const user = store.createUser(username, password);
  req.session.userId = user.id;
  res.redirect('/');
});

app.get('/login', (req, res) => {
  res.render('login', { error: null });
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = store.findUserByUsername(username);
  if (!user || user.password !== password) {
    return res.render('login', { error: 'Invalid username or password' });
  }
  req.session.userId = user.id;
  res.redirect('/');
});

app.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

// ---------- FEED / POSTS ----------

app.get('/', requireLogin, (req, res) => {
  const allPosts = store.getAllPosts().map(post => ({
    ...post,
    author: store.findUserById(post.userId),
    commentList: store.getCommentsForPost(post.id).map(c => ({
      ...c,
      author: store.findUserById(c.userId)
    }))
  }));
  res.render('feed', { posts: allPosts });
});

app.post('/posts', requireLogin, (req, res) => {
  const { content } = req.body;
  if (content && content.trim()) {
    store.createPost(req.session.userId, content.trim());
  }
  res.redirect('/');
});

app.post('/posts/:id/like', requireLogin, (req, res) => {
  store.toggleLike(req.params.id, req.session.userId);
  res.redirect('/');
});

app.post('/posts/:id/comments', requireLogin, (req, res) => {
  const { content } = req.body;
  if (content && content.trim()) {
    store.addComment(req.params.id, req.session.userId, content.trim());
  }
  res.redirect('/');
});

// ---------- PROFILES & FOLLOW ----------

app.get('/users/:id', requireLogin, (req, res) => {
  const profileUser = store.findUserById(req.params.id);
  if (!profileUser) return res.status(404).send('User not found');

  const userPosts = store.getAllPosts()
    .filter(p => p.userId === profileUser.id)
    .map(post => ({
      ...post,
      author: profileUser,
      commentList: store.getCommentsForPost(post.id).map(c => ({
        ...c,
        author: store.findUserById(c.userId)
      }))
    }));

  res.render('profile', { profileUser, posts: userPosts });
});

app.post('/users/:id/follow', requireLogin, (req, res) => {
  store.toggleFollow(req.session.userId, req.params.id);
  res.redirect('/users/' + req.params.id);
});

app.post('/profile/bio', requireLogin, (req, res) => {
  const user = store.findUserById(req.session.userId);
  user.bio = req.body.bio || '';
  res.redirect('/users/' + user.id);
});

// ---------- USERS LIST ----------

app.get('/users', requireLogin, (req, res) => {
  res.render('users', { users: store.users });
});

app.listen(PORT, () => {
  console.log(`Mini Social running at http://localhost:${PORT}`);
});