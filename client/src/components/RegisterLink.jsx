import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { closedRegistrationMessage, isRegistrationClosed } from '../data/event';
import AlertModal from './AlertModal';

/**
 * Navigates to the registration form while open, or shows a closed notice after the deadline.
 */
export default function RegisterLink({ className, children }) {
  const navigate = useNavigate();
  const [closedNotice, setClosedNotice] = useState(false);

  const handleClick = () => {
    if (isRegistrationClosed()) {
      setClosedNotice(true);
      return;
    }
    navigate('/register');
  };

  return (
    <>
      <button type="button" className={className} onClick={handleClick}>
        {children}
      </button>
      <AlertModal
        open={closedNotice}
        title="Registrations Closed"
        message={closedRegistrationMessage}
        onClose={() => setClosedNotice(false)}
      />
    </>
  );
}
