import { register } from '../../data/auth-api';

export default class RegisterPage {
  async render() {
    return `
    <div class="auth-body">
      <div class="auth-box register-compact">

        <h2 class="auth-title">Join the MapStories Community</h2>

        <form id="registerForm" class="auth-form">

          <!-- USERNAME -->
          <input 
            id="name" 
            type="text" 
            class="input-flat" 
            placeholder="Username"
            required
          >

          <!-- EMAIL -->
          <input 
            id="email" 
            type="email" 
            class="input-flat" 
            placeholder="Email Address"
            required
          >

          <!-- PASSWORD -->
          <div class="input-wrapper flat">
            <input 
              id="password" 
              type="password" 
              placeholder="Password"
              required
            >
            <i class="fa-solid fa-lock"></i>
          </div>

          <!-- CONFIRM PASSWORD -->
          <div class="input-wrapper flat">
            <input 
              id="confirmPassword" 
              type="password" 
              placeholder="Confirm Password"
              required
            >
            <i class="fa-solid fa-lock"></i>
          </div>

          <!-- TERMS -->
          <div class="terms-container">
            <input type="checkbox" id="terms" required>
            <label for="terms">
              I agree to the 
              <a href="#">Terms</a> & 
              <a href="#">Privacy</a>
            </label>
          </div>

          <!-- BUTTON -->
          <button type="submit" class="btn-register">
            REGISTER
          </button>

        </form>

        <!-- FOOTER -->
        <div class="auth-footer">
          Already have an account?
          <a href="#/login">Login</a>
        </div>

      </div>
    </div>
    `;
  }

  async afterRender() {
    const form = document.getElementById('registerForm');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value.trim();
      const confirmPassword = document.getElementById('confirmPassword').value.trim();
      const terms = document.getElementById('terms').checked;

      if (!name || !email || !password) {
        alert('Semua field wajib diisi!');
        return;
      }

      if (password.length < 6) {
        alert('Password minimal 6 karakter!');
        return;
      }

      if (password !== confirmPassword) {
        alert('Password tidak sama!');
        return;
      }

      if (!terms) {
        alert('Harus menyetujui Terms!');
        return;
      }

      const btn = form.querySelector('button');
      btn.disabled = true;
      btn.textContent = 'Loading...';

      try {
        const result = await register({ name, email, password });

        if (result.error) {
          alert(result.message);
          return;
        }

        alert('Register berhasil! 🎉');
        window.location.hash = '#/login';

      } catch (err) {
        console.error(err);
        alert('Terjadi kesalahan saat register');
      } finally {
        btn.disabled = false;
        btn.textContent = 'REGISTER';
      }
    });
  }
}