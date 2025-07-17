import React, { useState, useEffect } from 'react';
import { Card, CardContent, Typography, Button, List, ListItem, ListItemText, Divider, Box, CircularProgress } from '@mui/material';
import smsBroadcastService from '../../services/sms-broadcast-service';

const SmsTester = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [bankSenders, setBankSenders] = useState([]);
  const [lastChecked, setLastChecked] = useState(null);

  useEffect(() => {
    const loadBankSenders = async () => {
      await smsBroadcastService.loadBankSendersFromStorage();
      setBankSenders(smsBroadcastService.bankSenders || []);
    };
    
    loadBankSenders();
  }, []);

  const handleCheckSms = async () => {
    setLoading(true);
    try {
      // For testing purposes, we'll just show a message that manual checking is no longer needed
      alert('Manual checking is no longer needed with the broadcast receiver. SMS will be automatically processed when received.');
      setLastChecked(new Date().toLocaleString());
    } catch (error) {
      console.error('Error checking SMS:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshBankSenders = async () => {
    setLoading(true);
    try {
      await smsBroadcastService.refreshBankSenders();
      setBankSenders(smsBroadcastService.bankSenders || []);
    } catch (error) {
      console.error('Error refreshing bank senders:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant="h6" component="h2" gutterBottom>
          SMS Testing Tool
        </Typography>
        
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Use this tool to check if SMS messages are being received from your bank.
        </Typography>
        
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2">Configured Bank Senders:</Typography>
          {bankSenders.length > 0 ? (
            <List dense>
              {bankSenders.map((sender, index) => (
                <ListItem key={index}>
                  <ListItemText 
                    primary={`${sender.bank_name}`} 
                    secondary={`Number: ${sender.sender_number}`} 
                  />
                </ListItem>
              ))}
            </List>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No bank senders configured. Please add a bank account first.
            </Typography>
          )}
          <Button 
            variant="outlined" 
            size="small"
            onClick={handleRefreshBankSenders}
            disabled={loading}
            sx={{ mt: 1 }}
          >
            Refresh Bank Senders
          </Button>
        </Box>
        
        <Divider sx={{ my: 2 }} />
        
        <Button 
          variant="contained" 
          onClick={handleCheckSms}
          disabled={loading}
          fullWidth
          sx={{ mb: 2 }}
        >
          {loading ? <CircularProgress size={24} /> : 'Check for SMS Messages'}
        </Button>
        
        {lastChecked && (
          <Typography variant="caption" display="block" gutterBottom>
            Last checked: {lastChecked}
          </Typography>
        )}
        
        <Typography variant="subtitle2" sx={{ mt: 2 }}>
          Messages Found: {messages.length}
        </Typography>
        
        {messages.length > 0 ? (
          <List>
            {messages.map((msg, index) => (
              <React.Fragment key={index}>
                <ListItem alignItems="flex-start">
                  <ListItemText
                    primary={`From: ${msg.address}`}
                    secondary={
                      <>
                        <Typography component="span" variant="body2" color="text.primary">
                          {msg.date}
                        </Typography>
                        <Typography component="p" variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                          {msg.body}
                        </Typography>
                      </>
                    }
                  />
                </ListItem>
                {index < messages.length - 1 && <Divider />}
              </React.Fragment>
            ))}
          </List>
        ) : lastChecked && (
          <Typography variant="body2" color="text.secondary">
            No SMS messages found in the last hour.
          </Typography>
        )}
      </CardContent>
    </Card>
  );
};

export default SmsTester; 