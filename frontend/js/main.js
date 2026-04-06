document.addEventListener('DOMContentLoaded', () => {
    checkAuthStatus();

    // Login Form Submit
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;

            try {
                const res = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();
                
                if (res.ok) {
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('userRole', data.role);
                    alert('Login successful');
                    window.location.reload();
                } else {
                    alert(data.message);
                }
            } catch (error) {
                console.error(error);
                alert('An error occurred during login');
            }
        });
    }

    // Register Form Submit
    const registerForm = document.getElementById('register-form');
    let pendingEmail = '';
    
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('reg-name').value;
            const email = document.getElementById('reg-email').value;
            const phone = document.getElementById('reg-phone').value;
            const password = document.getElementById('reg-password').value;

            try {
                const res = await fetch('/api/auth/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, phone, password })
                });
                const data = await res.json();
                
                if (res.ok) {
                    pendingEmail = email;
                    document.getElementById('otp-modal').style.display = 'flex';
                } else {
                    alert(data.message);
                }
            } catch (error) {
                console.error(error);
                alert('An error occurred during registration');
            }
        });
    }

    // OTP Verify Form
    const otpForm = document.getElementById('otp-form');
    if (otpForm) {
        otpForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const otp = document.getElementById('otp-input').value;

            try {
                const res = await fetch('/api/auth/verify-otp', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: pendingEmail, otp })
                });
                const data = await res.json();
                
                if (res.ok) {
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('userRole', data.role);
                    alert('Registration and Verification successful!');
                    window.location.reload();
                } else {
                    alert(data.message);
                }
            } catch (error) {
                console.error(error);
                alert('OTP verification failed');
            }
        });
    }
});

// UI Toggles
function toggleAuth(type) {
    if (type === 'register') {
        document.getElementById('login-container').style.display = 'none';
        document.getElementById('register-container').style.display = 'block';
    } else {
        document.getElementById('register-container').style.display = 'none';
        document.getElementById('login-container').style.display = 'block';
    }
}

function closeOtpModal() {
    document.getElementById('otp-modal').style.display = 'none';
}

function checkAuthStatus() {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('userRole');
    
    if (token) {
        const loginContainer = document.getElementById('login-container');
        const registerContainer = document.getElementById('register-container');
        const notice = document.getElementById('logged-in-notice');
        
        if(loginContainer) loginContainer.style.display = 'none';
        if(registerContainer) registerContainer.style.display = 'none';
        if(notice) notice.style.display = 'block';
    }
}

function logoutUser() {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    window.location.reload();
}

function goToDashboard() {
    const role = localStorage.getItem('userRole');
    if (role === 'admin') {
        window.location.href = 'admin-dashboard.html';
    } else {
        window.location.href = 'user-dashboard.html';
    }
}
