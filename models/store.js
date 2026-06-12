// In-memory data store
let users = [];      // { id, username, password, bio, followers: [ids], following: [ids] }
let posts = [];      // { id, userId, content, likes: [userIds], createdAt }
let comments = [];   // { id, postId, userId, content, createdAt }

let userIdCounter = 1;
let postIdCounter = 1;
let commentIdCounter = 1;

module.exports = {
  users, posts, comments,

  createUser(username, password) {
    const user = {
      id: userIdCounter++,
      username,
      password,
      bio: '',
      followers: [],
      following: []
    };
    users.push(user);
    return user;
  },

  findUserByUsername(username) {
    return users.find(u => u.username === username);
  },

  findUserById(id) {
    return users.find(u => u.id === Number(id));
  },

  createPost(userId, content) {
    const post = {
      id: postIdCounter++,
      userId: Number(userId),
      content,
      likes: [],
      createdAt: new Date()
    };
    posts.push(post);
    return post;
  },

  getAllPosts() {
    return posts.slice().sort((a, b) => b.createdAt - a.createdAt);
  },

  findPostById(id) {
    return posts.find(p => p.id === Number(id));
  },

  toggleLike(postId, userId) {
    const post = this.findPostById(postId);
    if (!post) return null;
    userId = Number(userId);
    const idx = post.likes.indexOf(userId);
    if (idx === -1) post.likes.push(userId);
    else post.likes.splice(idx, 1);
    return post;
  },

  addComment(postId, userId, content) {
    const comment = {
      id: commentIdCounter++,
      postId: Number(postId),
      userId: Number(userId),
      content,
      createdAt: new Date()
    };
    comments.push(comment);
    return comment;
  },

  getCommentsForPost(postId) {
    return comments.filter(c => c.postId === Number(postId))
                    .sort((a, b) => a.createdAt - b.createdAt);
  },

  toggleFollow(currentUserId, targetUserId) {
    currentUserId = Number(currentUserId);
    targetUserId = Number(targetUserId);
    const current = this.findUserById(currentUserId);
    const target = this.findUserById(targetUserId);
    if (!current || !target || currentUserId === targetUserId) return null;

    const idx = current.following.indexOf(targetUserId);
    if (idx === -1) {
      current.following.push(targetUserId);
      target.followers.push(currentUserId);
    } else {
      current.following.splice(idx, 1);
      target.followers.splice(target.followers.indexOf(currentUserId), 1);
    }
    return target;
  }
};
