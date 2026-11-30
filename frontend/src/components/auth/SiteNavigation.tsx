import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';

function SiteNavigation() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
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
    </header>
  );
}

export default SiteNavigation;
