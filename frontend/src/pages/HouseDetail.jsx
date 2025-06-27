import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Container, Typography, Box, Button, Grid, Card, CardContent,
  Tabs, Tab, CircularProgress, Snackbar, Alert, Divider,
  List, ListItem, ListItemText, ListItemAvatar, Avatar, ListItemSecondaryAction,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Switch, FormControlLabel, MenuItem, Select, FormControl, InputLabel, CardActionArea,
  Chip
} from '@mui/material';
import {
  People as PeopleIcon,
  Settings as SettingsIcon,
  ArrowBack as ArrowBackIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Restaurant as RestaurantIcon,
  DinnerDining as DinnerIcon,
  BreakfastDining as BreakfastIcon,
  AttachMoney as MoneyIcon,
  AccountBalance as AccountBalanceIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { houseService } from '../services/api';

const HouseDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [house, setHouse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('members');
  const [isAdmin, setIsAdmin] = useState(false);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [houseSettings, setHouseSettings] = useState({
    breakfast_factor: 0.5,
    lunch_factor: 1.0,
    dinner_factor: 1.0,
    breakfast_cutoff: '08:00',
    lunch_cutoff: '12:00',
    dinner_cutoff: '19:00'
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Only attempt API calls if id exists
        if (id) {
          await fetchHouseDetails();
          setError(null);
        } else {
          setError('Invalid house ID');
          // Redirect to houses list if ID is invalid
          navigate('/houses');
        }
      } catch (err) {
        console.error('Error loading data:', err);
        setError('Failed to load data. Please try again later.');
        
        // Only redirect on 403 or 404 errors
        if (err.response && (err.response.status === 403 || err.response.status === 404)) {
          navigate('/houses');
        }
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchHouseDetails = async () => {
    try {
      setLoading(true);
      const response = await houseService.getHouse(id);
      setHouse(response);
      
      // Check if current user is admin
      const currentUserMember = response.members?.find(m => m.user_id === user.id);
      setIsAdmin(currentUserMember?.is_admin || false);
      
      // Set house settings if available
      if (response.settings) {
        setHouseSettings(response.settings);
      }
      
      setError(null);
    } catch (err) {
      console.error('Error fetching house details:', err);
      setError('Failed to load house details');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const handleInviteMember = async () => {
    if (!inviteEmail) {
      setSnackbar({
        open: true,
        message: 'Please enter an email address',
        severity: 'error'
      });
      return;
    }
    
    try {
      setLoading(true);
      await houseService.inviteMember(id, inviteEmail);
      setInviteDialogOpen(false);
      setInviteEmail('');
      setSnackbar({
        open: true,
        message: 'Invitation sent successfully',
        severity: 'success'
      });
      
      // Refresh house details
      fetchHouseDetails();
    } catch (err) {
      console.error('Error inviting member:', err);
      setSnackbar({
        open: true,
        message: err.response?.data?.message || 'Failed to send invitation',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!window.confirm('Are you sure you want to remove this member?')) {
      return;
    }
    
    try {
      setLoading(true);
      await houseService.removeMember(id, memberId);
      setSnackbar({
        open: true,
        message: 'Member removed successfully',
        severity: 'success'
      });
      
      // Refresh house details
      fetchHouseDetails();
    } catch (err) {
      console.error('Error removing member:', err);
      setSnackbar({
        open: true,
        message: err.response?.data?.message || 'Failed to remove member',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAdmin = async (memberId, isAdmin) => {
    try {
      setLoading(true);
      await houseService.updateMember(id, memberId, { is_admin: isAdmin });
      setSnackbar({
        open: true,
        message: `Admin status ${isAdmin ? 'granted' : 'revoked'} successfully`,
        severity: 'success'
      });
      
      // Refresh house details
      fetchHouseDetails();
    } catch (err) {
      console.error('Error updating member:', err);
      setSnackbar({
        open: true,
        message: 'Failed to update member',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateSettings = async () => {
    try {
      setLoading(true);
      await houseService.updateSettings(id, houseSettings);
      setSnackbar({
        open: true,
        message: 'Settings updated successfully',
        severity: 'success'
      });
      
      // Refresh house details
      fetchHouseDetails();
    } catch (err) {
      console.error('Error updating settings:', err);
      setSnackbar({
        open: true,
        message: 'Failed to update settings',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const renderFeatureCards = () => {
    console.log('Rendering feature cards with house ID:', id);
    
    return (
      <Grid container spacing={3} sx={{ mt: 3 }}>
        <Grid item xs={12} md={4}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <CardActionArea 
              component={Link} 
              to={`/houses/${id}/expenses`}
              onClick={(e) => {
                console.log('Expense card clicked, navigating to:', `/houses/${id}/expenses`);
              }}
            >
              <CardContent sx={{ textAlign: 'center', py: 4 }}>
                <MoneyIcon color="primary" sx={{ fontSize: 48, mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Expenses
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Manage house expenses and approvals
                </Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <CardActionArea 
              component={Link} 
              to={`/houses/${id}/meal-attendance`}
              onClick={(e) => {
                console.log('Meal attendance card clicked, navigating to:', `/houses/${id}/meal-attendance`);
              }}
            >
              <CardContent sx={{ textAlign: 'center', py: 4 }}>
                <RestaurantIcon color="secondary" sx={{ fontSize: 48, mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Meal Attendance
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Track daily meals and attendance
                </Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <CardActionArea 
              component={Link} 
              to={`/houses/${id}/balance`}
              onClick={(e) => {
                console.log('Balance card clicked, navigating to:', `/houses/${id}/balance`);
              }}
            >
              <CardContent sx={{ textAlign: 'center', py: 4 }}>
                <AccountBalanceIcon color="success" sx={{ fontSize: 48, mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Balance & Settlements
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  View balances and settle payments
                </Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        </Grid>
      </Grid>
    );
  };

  const renderMembersTab = () => {
    return (
      <Box>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6">
            Members ({house?.members?.length || 0})
          </Typography>
          {isAdmin && (
            <Button
              variant="contained"
              color="primary"
              startIcon={<AddIcon />}
              onClick={() => setInviteDialogOpen(true)}
            >
              Invite Member
            </Button>
          )}
        </Box>

        <Card variant="outlined">
          <List>
            {house?.members?.length === 0 ? (
              <ListItem>
                <ListItemText primary="No members found" />
              </ListItem>
            ) : (
              house?.members?.map((member) => (
                <ListItem key={member.id} divider>
                  <ListItemAvatar>
                    <Avatar>
                      {member.users?.name ? member.users.name.charAt(0) : 'U'}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText 
                    primary={
                      <Box display="flex" alignItems="center">
                        {member.users?.name}
                        {member.is_admin && (
                          <Chip 
                            label="Admin" 
                            color="primary" 
                            size="small" 
                            sx={{ ml: 1 }}
                          />
                        )}
                        {member.user_id === user.id && (
                          <Chip 
                            label="You" 
                            color="secondary" 
                            size="small" 
                            sx={{ ml: 1 }}
                          />
                        )}
                      </Box>
                    }
                    secondary={member.users?.email}
                  />
                  {isAdmin && member.user_id !== user.id && (
                    <ListItemSecondaryAction>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={member.is_admin}
                            onChange={(e) => handleToggleAdmin(member.id, e.target.checked)}
                            disabled={loading}
                          />
                        }
                        label="Admin"
                      />
                      <IconButton 
                        edge="end" 
                        aria-label="delete"
                        onClick={() => handleRemoveMember(member.id)}
                        disabled={loading}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </ListItemSecondaryAction>
                  )}
                </ListItem>
              ))
            )}
          </List>
        </Card>
      </Box>
    );
  };

  const renderSettingsTab = () => {
    return (
      <Box>
        <Typography variant="h6" gutterBottom>
          House Settings
        </Typography>
        
        <Card variant="outlined" sx={{ p: 3 }}>
          <Typography variant="subtitle1" gutterBottom>
            Meal Factors
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            Set the weight for each meal type when calculating meal costs.
          </Typography>
          
          <Grid container spacing={3} mb={3}>
            <Grid item xs={12} md={4}>
              <FormControl fullWidth>
                <InputLabel id="breakfast-factor-label">Breakfast Factor</InputLabel>
                <Select
                  labelId="breakfast-factor-label"
                  value={houseSettings.breakfast_factor}
                  label="Breakfast Factor"
                  onChange={(e) => setHouseSettings({ ...houseSettings, breakfast_factor: e.target.value })}
                >
                  <MenuItem value={0.1}>0.1</MenuItem>
                  <MenuItem value={0.2}>0.2</MenuItem>
                  <MenuItem value={0.3}>0.3</MenuItem>
                  <MenuItem value={0.4}>0.4</MenuItem>
                  <MenuItem value={0.5}>0.5</MenuItem>
                  <MenuItem value={0.6}>0.6</MenuItem>
                  <MenuItem value={0.7}>0.7</MenuItem>
                  <MenuItem value={0.8}>0.8</MenuItem>
                  <MenuItem value={0.9}>0.9</MenuItem>
                  <MenuItem value={1.0}>1.0</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <FormControl fullWidth>
                <InputLabel id="lunch-factor-label">Lunch Factor</InputLabel>
                <Select
                  labelId="lunch-factor-label"
                  value={houseSettings.lunch_factor}
                  label="Lunch Factor"
                  onChange={(e) => setHouseSettings({ ...houseSettings, lunch_factor: e.target.value })}
                >
                  <MenuItem value={0.1}>0.1</MenuItem>
                  <MenuItem value={0.2}>0.2</MenuItem>
                  <MenuItem value={0.3}>0.3</MenuItem>
                  <MenuItem value={0.4}>0.4</MenuItem>
                  <MenuItem value={0.5}>0.5</MenuItem>
                  <MenuItem value={0.6}>0.6</MenuItem>
                  <MenuItem value={0.7}>0.7</MenuItem>
                  <MenuItem value={0.8}>0.8</MenuItem>
                  <MenuItem value={0.9}>0.9</MenuItem>
                  <MenuItem value={1.0}>1.0</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <FormControl fullWidth>
                <InputLabel id="dinner-factor-label">Dinner Factor</InputLabel>
                <Select
                  labelId="dinner-factor-label"
                  value={houseSettings.dinner_factor}
                  label="Dinner Factor"
                  onChange={(e) => setHouseSettings({ ...houseSettings, dinner_factor: e.target.value })}
                >
                  <MenuItem value={0.1}>0.1</MenuItem>
                  <MenuItem value={0.2}>0.2</MenuItem>
                  <MenuItem value={0.3}>0.3</MenuItem>
                  <MenuItem value={0.4}>0.4</MenuItem>
                  <MenuItem value={0.5}>0.5</MenuItem>
                  <MenuItem value={0.6}>0.6</MenuItem>
                  <MenuItem value={0.7}>0.7</MenuItem>
                  <MenuItem value={0.8}>0.8</MenuItem>
                  <MenuItem value={0.9}>0.9</MenuItem>
                  <MenuItem value={1.0}>1.0</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
          
          <Divider sx={{ my: 3 }} />
          
          <Typography variant="subtitle1" gutterBottom>
            Meal Cutoff Times
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            Set the cutoff times for marking attendance for each meal.
          </Typography>
          
          <Grid container spacing={3}>
            <Grid item xs={12} md={4}>
              <TextField
                label="Breakfast Cutoff"
                type="time"
                value={houseSettings.breakfast_cutoff}
                onChange={(e) => setHouseSettings({ ...houseSettings, breakfast_cutoff: e.target.value })}
                fullWidth
                InputLabelProps={{
                  shrink: true,
                }}
              />
            </Grid>
            
            <Grid item xs={12} md={4}>
              <TextField
                label="Lunch Cutoff"
                type="time"
                value={houseSettings.lunch_cutoff}
                onChange={(e) => setHouseSettings({ ...houseSettings, lunch_cutoff: e.target.value })}
                fullWidth
                InputLabelProps={{
                  shrink: true,
                }}
              />
            </Grid>
            
            <Grid item xs={12} md={4}>
              <TextField
                label="Dinner Cutoff"
                type="time"
                value={houseSettings.dinner_cutoff}
                onChange={(e) => setHouseSettings({ ...houseSettings, dinner_cutoff: e.target.value })}
                fullWidth
                InputLabelProps={{
                  shrink: true,
                }}
              />
            </Grid>
          </Grid>
          
          <Box mt={3} display="flex" justifyContent="flex-end">
            <Button 
              variant="contained" 
              color="primary"
              onClick={handleUpdateSettings}
              disabled={loading}
            >
              {loading ? <CircularProgress size={24} /> : 'Save Settings'}
            </Button>
          </Box>
        </Card>
      </Box>
    );
  };

  const renderInviteDialog = () => {
    return (
      <Dialog open={inviteDialogOpen} onClose={() => setInviteDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Invite Member</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            id="email"
            label="Email Address"
            type="email"
            fullWidth
            variant="outlined"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            required
            sx={{ mt: 1 }}
            helperText="User must already have an account in the system"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInviteDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleInviteMember} 
            variant="contained" 
            color="primary"
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Send Invitation'}
          </Button>
        </DialogActions>
      </Dialog>
    );
  };

  if (loading && !house) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Box display="flex" justifyContent="center" my={8}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box display="flex" alignItems="center" mb={3}>
        <Button 
          startIcon={<ArrowBackIcon />} 
          onClick={() => navigate('/houses')}
          sx={{ mr: 2 }}
        >
          Back to Houses
        </Button>
        <Typography variant="h4" component="h1">
          {house?.name || 'House Details'}
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box display="flex" justifyContent="center" my={8}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {renderFeatureCards()}
          
          <Box sx={{ mt: 4, mb: 2 }}>
            <Tabs
              value={activeTab}
              onChange={handleTabChange}
              aria-label="house tabs"
              variant="fullWidth"
            >
              <Tab 
                icon={<PeopleIcon />} 
                label="MEMBERS" 
                iconPosition="start"
                value="members"
              />
              <Tab 
                icon={<SettingsIcon />} 
                label="SETTINGS" 
                iconPosition="start"
                value="settings"
                disabled={!isAdmin}
              />
            </Tabs>
          </Box>

          {activeTab === 'members' && renderMembersTab()}
          {activeTab === 'settings' && renderSettingsTab()}
        </>
      )}

      {/* Member Invite Dialog */}
      {renderInviteDialog()}

      {/* Snackbar for notifications */}
      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={6000} 
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default HouseDetail; 