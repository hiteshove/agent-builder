'use client';

import { useState } from 'react';
import { useAppSelector } from '@/store/hooks';
import styles from './GeneralSettings.module.scss';

export default function GeneralSettings() {
  const { user: _user } = useAppSelector((state) => state.auth);
  const [theme, setTheme] = useState('Light Theme');
  const [language, setLanguage] = useState('English');
  const [timezone, setTimezone] = useState('GMT - Central European Time');
  const [enableSpeechToText, setEnableSpeechToText] = useState(false);
  const [voiceMode, setVoiceMode] = useState('multi');
  const [voiceModel, setVoiceModel] = useState('');
  const [notifications, setNotifications] = useState({
    email: false,
    inApp: false,
    push: false,
  });

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>General Setting</h2>
        <p className={styles.subtitle}>Manage basic details for your workspace.</p>
      </div>

      <div className={styles.section}>
        <label className={styles.label}>
          Theme
          <select 
            className={styles.select}
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
          >
            <option value="Light Theme">Light Theme</option>
            <option value="Dark Theme">Dark Theme</option>
            <option value="System">System</option>
          </select>
        </label>
      </div>

      <div className={styles.section}>
        <label className={styles.label}>
          System Language
          <select 
            className={styles.select}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="English">English</option>
            <option value="Spanish">Spanish</option>
            <option value="French">French</option>
            <option value="German">German</option>
          </select>
        </label>
      </div>

      <div className={styles.section}>
        <label className={styles.label}>
          Time Zone
          <select 
            className={styles.select}
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          >
            <option value="GMT - Central European Time">GMT - Central European Time</option>
            <option value="EST - Eastern Standard Time">EST - Eastern Standard Time</option>
            <option value="PST - Pacific Standard Time">PST - Pacific Standard Time</option>
            <option value="IST - Indian Standard Time">IST - Indian Standard Time</option>
          </select>
        </label>
      </div>

      <div className={styles.section}>
        <div className={styles.checkboxSection}>
          <label className={styles.checkboxLabel}>
            Notification Preferences
          </label>
          <div className={styles.checkboxGroup}>
            <label className={styles.checkbox}>
              <input 
                type="checkbox" 
                checked={notifications.email}
                onChange={(e) => setNotifications({...notifications, email: e.target.checked})}
              />
              <span>Email</span>
            </label>
            <label className={styles.checkbox}>
              <input 
                type="checkbox" 
                checked={notifications.inApp}
                onChange={(e) => setNotifications({...notifications, inApp: e.target.checked})}
              />
              <span>In-app</span>
            </label>
            <label className={styles.checkbox}>
              <input 
                type="checkbox" 
                checked={notifications.push}
                onChange={(e) => setNotifications({...notifications, push: e.target.checked})}
              />
              <span>Push</span>
            </label>
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.toggleSection}>
          <div className={styles.toggleLabel}>
            <span className={styles.toggleTitle}>Enable Speech-to-Text</span>
            <span className={styles.toggleSubtitle}>Based on No Text</span>
          </div>
          <label className={styles.toggle}>
            <input 
              type="checkbox"
              checked={enableSpeechToText}
              onChange={(e) => setEnableSpeechToText(e.target.checked)}
            />
            <span className={styles.toggleSlider}></span>
          </label>
        </div>
      </div>

      <div className={styles.section}>
        <label className={styles.label}>Mode</label>
        <div className={styles.radioGroup}>
          <label className={styles.radio}>
            <input 
              type="radio" 
              name="voiceMode"
              value="multi"
              checked={voiceMode === 'multi'}
              onChange={(e) => setVoiceMode(e.target.value)}
            />
            <span>Multi Language</span>
          </label>
          <label className={styles.radio}>
            <input 
              type="radio" 
              name="voiceMode"
              value="single"
              checked={voiceMode === 'single'}
              onChange={(e) => setVoiceMode(e.target.value)}
            />
            <span>Single Language</span>
          </label>
          <label className={styles.radio}>
            <input 
              type="radio" 
              name="voiceMode"
              value="extended"
              checked={voiceMode === 'extended'}
              onChange={(e) => setVoiceMode(e.target.value)}
            />
            <span>Extended Multi Language</span>
          </label>
        </div>
      </div>

      <div className={styles.section}>
        <label className={styles.label}>
          Preferred Voice Model
          <select 
            className={styles.select}
            value={voiceModel}
            onChange={(e) => setVoiceModel(e.target.value)}
          >
            <option value="">Select Voice Model</option>
            <option value="model1">Voice Model 1</option>
            <option value="model2">Voice Model 2</option>
            <option value="model3">Voice Model 3</option>
          </select>
        </label>
      </div>
    </div>
  );
}
