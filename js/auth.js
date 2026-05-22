
let USERS = [
  { id: 'user1', username: 'alper', password: '1234', name: 'Alper Dur', role: 'user' },
  { id: 'user2', username: 'ayse', password: '1234', name: 'Ayşe Kaya', role: 'user' },
  { id: 'admin', username: 'admin', password: 'admin123', name: 'Admin', role: 'admin' }
];

let currentUser = null;

function initAuth() {
  const saved = localStorage.getItem('sp_session');
  if (saved) {
    currentUser = JSON.parse(saved);
    return true;
  }
  return false;
}

function login(username, password) {
  const user = USERS.find(u => u.username === username && u.password === password);
  if (user) {
    currentUser = user;
    localStorage.setItem('sp_session', JSON.stringify(user));
    return user;
  }
  return null;
}

function logout() {
  currentUser = null;
  localStorage.removeItem('sp_session');
}

function getCurrentUser() {
  return currentUser;
}

function isAdmin() {
  return currentUser && currentUser.role === 'admin';
}

function getAllUsers() {
  return USERS.filter(u => u.role === 'user');
}


function register(username, password, name) {

  const exists = USERS.some(u => u.username.toLowerCase() === username.toLowerCase());
  if (exists) {
    return { success: false, message: 'Bu kullanıcı adı zaten alınmış!' };
  }

  const newUser = {
    id: 'user_' + Date.now(), 
    username: username,
    password: password,
    name: name,
    role: 'user' 
  };

  USERS.push(newUser);
  return { success: true, user: newUser };
}