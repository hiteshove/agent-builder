'use client';

import { useState } from 'react';
import styles from './ConnectionsSettings.module.scss';

interface Connection {
  id: string;
  name: string;
  icon: string;
  connected: boolean;
}

export default function ConnectionsSettings() {
  const [connections, setConnections] = useState<Connection[]>([
    { id: 'google', name: 'Google Calendar', icon: '/google-icon.svg', connected: false },
    { id: 'outlook', name: 'Outlook', icon: '/microsoft-icon.svg', connected: false },
    { id: 'email', name: 'Email', icon: '/email-icon.svg', connected: false },
    { id: 'slack', name: 'Slack', icon: '/slack-icon.svg', connected: false },
  ]);

  const _handleToggle = (id: string) => {
    setConnections(connections.map(conn =>
      conn.id === id ? { ...conn, connected: !conn.connected } : conn
    ));
  };

  const handleRemove = (id: string) => {
    // console.log('Remove connection:', id);
    // TODO: Implement remove functionality
    setConnections(connections.map(conn =>
      conn.id === id ? { ...conn, connected: false } : conn
    ));
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>Connections</h2>
        <p className={styles.subtitle}>Organize and customize your workspace.</p>
      </div>

      <div className={styles.connectionList}>
        {connections.map((connection) => (
          <div key={connection.id} className={styles.connectionCard}>
            <div className={styles.connectionInfo}>
              <div className={styles.connectionIcon}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <rect width="24" height="24" rx="4" fill="#E8F4FF"/>
                  <path d="M12 8V12L15 15" stroke="#0079E9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span className={styles.connectionName}>{connection.name}</span>
            </div>
            <button 
              onClick={() => handleRemove(connection.id)}
              className={styles.removeButton}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
