import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import styles from './TopLoader.module.css';

export default function TopLoader() {
  const location = useLocation();
  const [stage, setStage] = useState('idle');

  useEffect(() => {
    setStage('running');
    const toDone = setTimeout(() => setStage('done'), 380);
    const toIdle = setTimeout(() => setStage('idle'), 620);
    return () => { clearTimeout(toDone); clearTimeout(toIdle); };
  }, [location.pathname]);

  return <div className={`${styles.bar} ${styles[stage]}`} />;
}
