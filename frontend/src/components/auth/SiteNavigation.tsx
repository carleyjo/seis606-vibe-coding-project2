import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';

function SiteNavigation() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState('');

  const handleLogout = async () => {
    setLogoutError('');
    try {
      await logout();
      navigate('/');
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Unable to log out.');
    }
  };

  return (
    <header className="site-header">
      <nav className="site-navigation" aria-label="Main navigation">
        <NavLink className="site-brand" to="/">TravelBuddy</NavLink>
        <div className="site-navigation__links">
          <NavLink to="/">Home</NavLink>
          {currentUser ? (
            <>
              <NavLink to="/profile">Profile</NavLink>
              <button type="button" className="site-navigation__logout" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <NavLink className="site-navigation__register" to="/register">Register</NavLink>
            </>
          )}
        </div>
      </nav>
      {logoutError && <p role="alert">{logoutError}</p>}
    </header>
  );
}

export default SiteNavigation;
