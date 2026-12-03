import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import './AuthPages.css';

function UserProfilePage() {
  const { currentUser, logout, updateProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  if (!currentUser) {
    return null;
  }

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await updateProfile(fullName);
      setIsEditing(false);
      setError('');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to update your profile.');
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : 'Unable to log out.');
    }
  };

  return (
    <main className="profile-page">
      <section className="profile-card" aria-labelledby="profile-heading">
        <div className="profile-card__intro">
          <p className="profile-eyebrow">YOUR ACCOUNT</p>
          <h1 id="profile-heading">Your profile</h1>
        </div>
        {error && <p className="auth-form__error" role="alert">{error}</p>}

        {isEditing ? (
          <form className="auth-form profile-edit-form" onSubmit={handleSave}>
            <div className="auth-field">
              <label htmlFor="profileFullName">Full Name</label>
              <input id="profileFullName" value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" />
            </div>
            <div className="profile-actions">
              <button className="profile-action" type="submit">Save Changes</button>
              <button className="profile-action profile-action--secondary" type="button" onClick={() => { setIsEditing(false); setFullName(currentUser.fullName); setError(''); }}>
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <dl className="profile-details">
            <div>
              <dt>Full Name</dt>
              <dd>{currentUser.fullName}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{currentUser.email}</dd>
            </div>
            <div>
              <dt>Saved Trip Count</dt>
              <dd>{currentUser.savedTripCount}</dd>
            </div>
          </dl>
        )}

        {!isEditing && (
          <div className="profile-actions">
            <button className="profile-action" type="button" onClick={() => { setFullName(currentUser.fullName); setIsEditing(true); }}>
              Edit Profile
            </button>
            <button className="profile-action profile-action--danger" type="button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
        <Link className="profile-back-link" to="/">Back to TravelBuddy</Link>
      </section>
    </main>
  );
}

export default UserProfilePage;
