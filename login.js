// Variable para almacenar el rol activo seleccionado en las pestañas
let selectedRoleHint = 'mozo';

function selectRoleTab(role) {
  selectedRoleHint = role;
  
  const tabMozo = document.getElementById('tabMozo');
  const tabCocina = document.getElementById('tabCocina');
  const usernameInput = document.getElementById('username');

  if (role === 'mozo') {
    tabMozo.classList.add('active');
    tabCocina.classList.remove('active');
    usernameInput.placeholder = 'Usuario Mozo (ej. mozo1)';
  } else {
    tabCocina.classList.add('active');
    tabMozo.classList.remove('active');
    usernameInput.placeholder = 'Usuario Cocina (ej. cocina)';
  }
}

// Función de autocompletado rápido
function fillQuickUser(username, password) {
  document.getElementById('username').value = username;
  document.getElementById('password').value = password;
  
  if (username.toLowerCase().includes('cocina')) {
    selectRoleTab('cocina');
  } else {
    selectRoleTab('mozo');
  }

  // Ocultar mensaje de error anterior si existía
  document.getElementById('errorBox').style.display = 'none';
}

// Listener para el login
document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const errorBox = document.getElementById('errorBox');
  errorBox.style.display = 'none';

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value.trim();

  if (!username || !password) {
    showError('Por favor completa todos los campos.');
    return;
  }

  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await res.json();

    if (res.ok) {
      // Almacenar los datos del usuario en localStorage
      localStorage.setItem('user', JSON.stringify(data));

      // Redirigir según el rol retornado por la API
      window.location.href = data.role === 'mozo' ? 'mozo.html' : 'cocinero.html';
    } else {
      showError(data.error || 'Usuario o contraseña incorrectos.');
    }
  } catch (error) {
    console.error('Error durante el inicio de sesión:', error);
    showError('No se pudo conectar con el servidor.');
  }
});

function showError(msg) {
  const errorBox = document.getElementById('errorBox');
  const errorText = document.getElementById('errorText');
  errorText.innerText = msg;
  errorBox.style.display = 'flex';
}