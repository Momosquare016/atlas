import React from 'react';
import BigAlert from './components/alert/BigAlert';

export default function AlertApp() {
  // Get message from URL params
  const params = new URLSearchParams(window.location.search);
  const message = params.get('message') || 'Time to get back to work!';

  const handleDismiss = () => {
    window.atlas.alert.dismiss();
  };

  return <BigAlert message={message} onDismiss={handleDismiss} />;
}
