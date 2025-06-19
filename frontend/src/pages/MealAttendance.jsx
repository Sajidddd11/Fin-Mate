import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container, Typography, Box, Button, Grid, Card, CardContent,
  CircularProgress, Snackbar, Alert,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, FormControlLabel, Checkbox, Paper, Divider,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip
} from '@mui/material';
import {
  Add as AddIcon,
  ArrowBack as ArrowBackIcon,
  CheckCircle as CheckCircleIcon,
  Restaurant as RestaurantIcon,
  FreeBreakfast as BreakfastIcon,
  DinnerDining as DinnerIcon,
  Restaurant as LunchIcon,
  CalendarToday as CalendarIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { mealAttendanceService, houseService } from '../services/api';
import { format, subDays, addDays } from 'date-fns';

const MealAttendance = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [house, setHouse] = useState(null);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [addAttendanceDialogOpen, setAddAttendanceDialogOpen] = useState(false);
  const [newAttendance, setNewAttendance] = useState({
    breakfast: false,
    lunch: false,
    dinner: false,
    attendance_date: format(new Date(), 'yyyy-MM-dd')
  });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [houseMembers, setHouseMembers] = useState([]);

  useEffect(() => {
    fetchHouseDetails();
    fetchAttendanceRecords();
  }, [id, selectedDate]);

  const fetchHouseDetails = async () => {
    try {
      const response = await houseService.getHouse(id);
      setHouse(response);
      setHouseMembers(response.members || []);
      
      // Check if current user is admin
      const currentUserMember = response.members?.find(m => m.user_id === user.id);
      setIsAdmin(currentUserMember?.is_admin || false);
    } catch (err) {
      console.error('Error fetching house details:', err);
      setError('Failed to load house details');
    }
  };

  const fetchAttendanceRecords = async () => {
    try {
      setLoading(true);
      const response = await mealAttendanceService.getAttendanceByDate(id, selectedDate);
      setAttendanceRecords(response);
      setError(null);
    } catch (err) {
      console.error('Error fetching attendance records:', err);
      setError('Failed to load attendance records');
      setSnackbar({
        open: true,
        message: 'Failed to load attendance records',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddAttendance = async () => {
    try {
      if (!newAttendance.breakfast && !newAttendance.lunch && !newAttendance.dinner) {
        setSnackbar({
          open: true,
          message: 'Please select at least one meal',
          severity: 'error'
        });
        return;
      }

      setLoading(true);
      await mealAttendanceService.createAttendance(id, newAttendance);
      setAddAttendanceDialogOpen(false);
      setNewAttendance({
        breakfast: false,
        lunch: false,
        dinner: false,
        attendance_date: format(new Date(), 'yyyy-MM-dd')
      });
      setSnackbar({
        open: true,
        message: 'Attendance recorded successfully',
        severity: 'success'
      });
      
      // Refresh attendance records
      fetchAttendanceRecords();
    } catch (err) {
      console.error('Error adding attendance:', err);
      setSnackbar({
        open: true,
        message: 'Failed to record attendance',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateAttendance = async (userId, meal, isPresent) => {
    try {
      setLoading(true);
      
      // Create an update object with the correct parameter structure
      const updateData = {
        user_id: userId,
        meal_date: selectedDate
      };
      
      // Set the appropriate meal field based on the meal parameter
      if (meal === 'breakfast') updateData.breakfast = isPresent;
      if (meal === 'lunch') updateData.lunch = isPresent;
      if (meal === 'dinner') updateData.dinner = isPresent;
      
      await mealAttendanceService.updateAttendance(id, updateData);
      
      // Refresh attendance records
      fetchAttendanceRecords();
      
      // Show success message
      setSnackbar({
        open: true,
        message: 'Attendance updated successfully',
        severity: 'success'
      });
    } catch (err) {
      console.error('Error updating attendance:', err);
      setSnackbar({
        open: true,
        message: 'Failed to update attendance',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const formatDate = (dateString) => {
    try {
      return format(new Date(dateString), 'MMM dd, yyyy');
    } catch (e) {
      return dateString;
    }
  };

  const handlePreviousDay = () => {
    const prevDay = subDays(new Date(selectedDate), 1);
    setSelectedDate(format(prevDay, 'yyyy-MM-dd'));
  };

  const handleNextDay = () => {
    const nextDay = addDays(new Date(selectedDate), 1);
    setSelectedDate(format(nextDay, 'yyyy-MM-dd'));
  };

  const getMemberAttendance = (memberId, meal) => {
    const record = attendanceRecords.find(
      r => r.user_id === memberId && r[meal] !== undefined
    );
    return record ? record[meal] : false;
  };

  if (loading && !house && attendanceRecords.length === 0) {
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
          onClick={() => navigate(`/houses/${id}`)}
          sx={{ mr: 2 }}
        >
          Back
        </Button>
        <Typography variant="h4" component="h1">
          Meal Attendance
        </Typography>
      </Box>

      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h6">
          {house?.name || 'Loading...'}
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          onClick={() => setAddAttendanceDialogOpen(true)}
        >
          Record My Attendance
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Button onClick={handlePreviousDay}>Previous Day</Button>
          <Box display="flex" alignItems="center">
            <CalendarIcon sx={{ mr: 1 }} />
            <Typography variant="h6">
              {formatDate(selectedDate)}
            </Typography>
          </Box>
          <Button onClick={handleNextDay}>Next Day</Button>
        </Box>
      </Paper>

      <TableContainer component={Paper} variant="outlined">
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Member</TableCell>
              <TableCell align="center">
                <Box display="flex" flexDirection="column" alignItems="center">
                  <BreakfastIcon />
                  <Typography variant="body2">Breakfast</Typography>
                </Box>
              </TableCell>
              <TableCell align="center">
                <Box display="flex" flexDirection="column" alignItems="center">
                  <LunchIcon />
                  <Typography variant="body2">Lunch</Typography>
                </Box>
              </TableCell>
              <TableCell align="center">
                <Box display="flex" flexDirection="column" alignItems="center">
                  <DinnerIcon />
                  <Typography variant="body2">Dinner</Typography>
                </Box>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {houseMembers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} align="center">
                  <Box py={3}>
                    <Typography variant="body1" color="text.secondary">
                      No members found
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              houseMembers.map((member) => (
                <TableRow key={member.user_id}>
                  <TableCell>{member.users?.name || 'Unknown'}</TableCell>
                  <TableCell align="center">
                    <Checkbox 
                      checked={getMemberAttendance(member.user_id, 'breakfast')}
                      onChange={(e) => handleUpdateAttendance(member.user_id, 'breakfast', e.target.checked)}
                      disabled={!isAdmin && member.user_id !== user.id}
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Checkbox 
                      checked={getMemberAttendance(member.user_id, 'lunch')}
                      onChange={(e) => handleUpdateAttendance(member.user_id, 'lunch', e.target.checked)}
                      disabled={!isAdmin && member.user_id !== user.id}
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Checkbox 
                      checked={getMemberAttendance(member.user_id, 'dinner')}
                      onChange={(e) => handleUpdateAttendance(member.user_id, 'dinner', e.target.checked)}
                      disabled={!isAdmin && member.user_id !== user.id}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add Attendance Dialog */}
      <Dialog open={addAttendanceDialogOpen} onClose={() => setAddAttendanceDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Record Meal Attendance</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                label="Date"
                type="date"
                fullWidth
                value={newAttendance.attendance_date}
                onChange={(e) => setNewAttendance({ ...newAttendance, attendance_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={newAttendance.breakfast}
                    onChange={(e) => setNewAttendance({ ...newAttendance, breakfast: e.target.checked })}
                  />
                }
                label="Breakfast"
              />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={newAttendance.lunch}
                    onChange={(e) => setNewAttendance({ ...newAttendance, lunch: e.target.checked })}
                  />
                }
                label="Lunch"
              />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={newAttendance.dinner}
                    onChange={(e) => setNewAttendance({ ...newAttendance, dinner: e.target.checked })}
                  />
                }
                label="Dinner"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddAttendanceDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleAddAttendance} 
            variant="contained" 
            color="primary"
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Save Attendance'}
          </Button>
        </DialogActions>
      </Dialog>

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

export default MealAttendance; 