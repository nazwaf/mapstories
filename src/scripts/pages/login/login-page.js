import { login } from '../../data/auth-api';

export default class LoginPage {
  async render() {
    return `
    <div class="auth-body">
      <div class="auth-box">

        <h2 class="auth-title">Login to Your Map</h2>

        <div class="profile-icon-large">
          <i class="fa-solid fa-user"></i>
        </div>

        <form id="loginForm" class="auth-form">

          <div class="input-group">
            <label>Email</label>
            <div class="input-wrapper">
              <input id="email" type="email" placeholder="Masukkan email" required>
              <i class="fa-solid fa-envelope"></i>
            </div>
          </div>

          <div class="input-group">
            <label>Password</label>
            <div class="input-wrapper">
              <input id="password" type="password" placeholder="Masukkan password" required>
              <i class="fa-solid fa-lock"></i>
            </div>
          </div>

          <div class="auth-options">
                    <label class="remember-me">
                        <input type="checkbox"> Remember Me
                    </label>
                    <a href="#" class="forgot-link">Forgot Password?</a>
                </div>

          <button type="submit" class="btn-auth-main">LOGIN</button>

        </form>

        <div class="auth-footer">
          Belum punya akun?
          <a href="#/register">Register</a>
        </div>

      </div>
    </div>
    `;
  }

  async afterRender() {
    const form = document.getElementById('loginForm');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value.trim();

      if (!email || !password) {
        alert('Email dan password wajib diisi!');
        return;
      }

      const btn = form.querySelector('button');
      btn.disabled = true;
      btn.textContent = 'Loading...';

      try {
        const result = await login({ email, password });

        if (result.error) {
          alert(result.message);
          return;
        }

        alert('Login berhasil! 🎉');
        window.location.hash = '#/';

      } catch (err) {
        console.error(err);
        alert('Terjadi kesalahan saat login');
      } finally {
        btn.disabled = false;
        btn.textContent = 'LOGIN';
      }
    });
  }
}