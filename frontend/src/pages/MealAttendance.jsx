import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Container, Row, Col, Card, Button, Table, Form, 
  Alert, Spinner, Badge, Tabs, Tab, Calendar
} from 'react-bootstrap';
import {
  getHouseById, 
  getUserMealAttendance, 
  getHouseMealAttendance, 
  updateMealAttendance,
  bulkUpdateMealAttendance,
  getMealAttendanceSummary
} from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const MealAttendance = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [house, setHouse] = useState(null);
  const [attendanceData, setAttendanceData] = useState([]);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('myAttendance');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1); // JavaScript months are 0-indexed

  console.log('MealAttendance component rendering with ID:', id);
  console.log('Current user:', user);

  const loadTabData = useCallback(async (tab) => {
    if (!id) {
      return;
    }
    
    try {
      setLoading(true);
      console.log(`Loading ${tab} data for house ID: ${id}, year: ${year}, month: ${month}`);
      
      if (tab === 'myAttendance') {
        const response = await getUserMealAttendance(id, year, month);
        console.log('User meal attendance data received:', response);
        
        // Extract data from response
        const attendance = response.data;
        
        // Ensure attendance is always an array
        if (Array.isArray(attendance)) {
          setAttendanceData(attendance);
        } else {
          console.error('Attendance data is not an array:', attendance);
          setAttendanceData([]);  // Set to empty array if not an array
          setError('Invalid attendance data format received.');
        }
      } else if (tab === 'houseAttendance') {
        const response = await getHouseMealAttendance(id, year, month);
        console.log('House meal attendance data received:', response);
        
        // Extract data from response
        const attendance = response.data;
        
        // For house attendance, ensure we have a valid structure
        if (attendance && typeof attendance === 'object') {
          // Make sure attendance.attendance is an array
          if (!Array.isArray(attendance.attendance)) {
            console.error('House attendance data is not an array:', attendance.attendance);
            attendance.attendance = [];
          }
          setAttendanceData(attendance);
        } else {
          console.error('Invalid house attendance data:', attendance);
          setAttendanceData({ attendance: [] });
        }
      } else if (tab === 'summary') {
        const response = await getMealAttendanceSummary(id, year, month);
        console.log('Meal attendance summary data received:', response);
        
        // Extract data from response
        const summaryData = response.data;
        
        // Ensure summary has valid structure
        if (summaryData && typeof summaryData === 'object') {
          // Make sure user_shares is an array
          if (!Array.isArray(summaryData.user_shares)) {
            console.error('Summary user_shares is not an array:', summaryData.user_shares);
            summaryData.user_shares = [];
          }
          setSummary(summaryData);
        } else {
          console.error('Invalid summary data:', summaryData);
          setSummary({
            total_meal_expense: 0,
            total_meal_units: 0,
            cost_per_meal_unit: 0,
            user_shares: []
          });
        }
      }
    } catch (err) {
      console.error(`Error loading ${tab} data:`, err);
      
      // Set appropriate defaults based on the tab
      if (tab === 'myAttendance') {
        setAttendanceData([]);
      } else if (tab === 'houseAttendance') {
        setAttendanceData({ attendance: [] });
      } else if (tab === 'summary') {
        setSummary({
          total_meal_expense: 0,
          total_meal_units: 0,
          cost_per_meal_unit: 0,
          user_shares: []
        });
      }
      
      setError(`Failed to load ${tab} data. Please try again later.`);
    } finally {
      setLoading(false);
    }
  }, [id, year, month]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Only attempt API calls if id exists
        if (id) {
          // Get house details
          const houseResponse = await getHouseById(id);
          setHouse(houseResponse.data);
          
          // Load data based on active tab
          await loadTabData(activeTab);
          setError(null);
        } else {
          setError('Invalid house ID');
          // Redirect to houses list if ID is invalid
          navigate('/houses');
        }
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Failed to load data. Please try again later.');
        
        // Only redirect on 403 or 404 errors
        if (err.response && (err.response.status === 403 || err.response.status === 404)) {
          navigate('/houses');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, year, month, activeTab, loadTabData, navigate]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    loadTabData(tab);
  };

  const handleAttendanceChange = async (date, mealType, isChecked) => {
    try {
      setLoading(true);
      
      const formattedDate = date.toISOString().split('T')[0];
      const attendanceData = {
        [mealType]: isChecked
      };
      
      const response = await updateMealAttendance(id, formattedDate, attendanceData);
      console.log('Attendance update response:', response);
      
      // Reload data
      await loadTabData(activeTab);
    } catch (err) {
      console.error('Error updating meal attendance:', err);
      setError('Failed to update attendance. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkAttendanceChange = async (attendanceUpdates) => {
    try {
      setLoading(true);
      const response = await bulkUpdateMealAttendance(id, attendanceUpdates);
      console.log('Bulk attendance update response:', response);
      
      // Reload data
      await loadTabData(activeTab);
    } catch (err) {
      console.error('Error bulk updating meal attendance:', err);
      setError('Failed to update attendance. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleMonthChange = (date) => {
    setYear(date.getFullYear());
    setMonth(date.getMonth() + 1);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  // Helper to get attendance for a specific date
  const getAttendanceForDate = (date) => {
    const formattedDate = date.toISOString().split('T')[0];
    
    // Ensure attendanceData is an array before using find
    if (!Array.isArray(attendanceData)) {
      console.error('attendanceData is not an array in getAttendanceForDate:', attendanceData);
      return {
        breakfast: false,
        lunch: false,
        dinner: false
      };
    }
    
    return attendanceData.find(a => a.meal_date === formattedDate) || {
      breakfast: false,
      lunch: false,
      dinner: false
    };
  };

  // Render calendar for personal attendance
  const renderMyAttendanceCalendar = () => {
    // Generate days in month
    const daysInMonth = new Date(year, month, 0).getDate();
    const days = [];
    
    // Check if attendanceData is an array
    if (!Array.isArray(attendanceData)) {
      console.error('attendanceData is not an array in renderMyAttendanceCalendar:', attendanceData);
      return (
        <Alert variant="danger">
          Error: Invalid attendance data format. Please try refreshing the page.
        </Alert>
      );
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month - 1, day);
      const formattedDate = date.toISOString().split('T')[0];
      const attendance = attendanceData.find(a => a.meal_date === formattedDate) || {
        breakfast: false,
        lunch: false,
        dinner: false
      };
      
      days.push(
        <tr key={day}>
          <td>{day}</td>
          <td>
            <Form.Check 
              type="checkbox"
              checked={attendance.breakfast || false}
              onChange={(e) => handleAttendanceChange(date, 'breakfast', e.target.checked)}
            />
          </td>
          <td>
            <Form.Check 
              type="checkbox"
              checked={attendance.lunch || false}
              onChange={(e) => handleAttendanceChange(date, 'lunch', e.target.checked)}
            />
          </td>
          <td>
            <Form.Check 
              type="checkbox"
              checked={attendance.dinner || false}
              onChange={(e) => handleAttendanceChange(date, 'dinner', e.target.checked)}
            />
          </td>
        </tr>
      );
    }
    
    return (
      <Table striped bordered hover>
        <thead>
          <tr>
            <th>Day</th>
            <th>Breakfast</th>
            <th>Lunch</th>
            <th>Dinner</th>
          </tr>
        </thead>
        <tbody>
          {days}
        </tbody>
      </Table>
    );
  };

  // Render house attendance
  const renderHouseAttendance = () => {
    // Check if attendanceData has valid structure
    if (!attendanceData || typeof attendanceData !== 'object') {
      console.error('Invalid attendanceData structure in renderHouseAttendance:', attendanceData);
      return <Alert variant="danger">Error: Invalid attendance data format. Please try refreshing the page.</Alert>;
    }
    
    // Check if attendance array exists and is valid
    if (!attendanceData.attendance || !Array.isArray(attendanceData.attendance) || attendanceData.attendance.length === 0) {
      return <Alert variant="info">No attendance data available for this month.</Alert>;
    }
    
    return (
      <Table responsive striped bordered hover>
        <thead>
          <tr>
            <th>Member</th>
            <th>Breakfast Count</th>
            <th>Lunch Count</th>
            <th>Dinner Count</th>
            <th>Total Meal Units</th>
          </tr>
        </thead>
        <tbody>
          {attendanceData.attendance.map(member => {
            // Ensure member has valid summary data
            const summary = member.summary || { 
              breakfast_count: 0, 
              lunch_count: 0, 
              dinner_count: 0, 
              total_meal_units: 0 
            };
            
            return (
              <tr key={member.user_id || Math.random().toString()}>
                <td>{member.name || 'Unknown'}</td>
                <td>{summary.breakfast_count || 0}</td>
                <td>{summary.lunch_count || 0}</td>
                <td>{summary.dinner_count || 0}</td>
                <td>{(summary.total_meal_units || 0).toFixed(1)}</td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    );
  };

  // Render summary
  const renderSummary = () => {
    // Check if summary has valid structure
    if (!summary || typeof summary !== 'object') {
      console.error('Invalid summary data in renderSummary:', summary);
      return <Alert variant="danger">Error: Invalid summary data format. Please try refreshing the page.</Alert>;
    }
    
    // Ensure summary has all required properties with defaults
    const totalMealExpense = summary.total_meal_expense || 0;
    const totalMealUnits = summary.total_meal_units || 0;
    const costPerMealUnit = summary.cost_per_meal_unit || 0;
    const userShares = Array.isArray(summary.user_shares) ? summary.user_shares : [];
    
    return (
      <>
        <Card className="mb-4">
          <Card.Header>
            <h5 className="mb-0">How Meal Expenses Are Distributed</h5>
          </Card.Header>
          <Card.Body>
            <p>Meal expenses are distributed based on actual meal attendance, not equally among all members.</p>
            <ol>
              <li>Each meal has a weight: breakfast, lunch, and dinner may have different weights</li>
              <li>Your <strong>meal units</strong> are calculated by adding up all the meals you attended with their respective weights</li>
              <li>The <strong>cost per meal unit</strong> is calculated by dividing the total meal expense by the total meal units of all members</li>
              <li>Your <strong>meal share</strong> is your meal units multiplied by the cost per meal unit</li>
            </ol>
            <p className="mb-0"><strong>Example:</strong> If you attended 10 dinners (1.0 unit each) and 5 breakfasts (0.5 units each), your total is 12.5 meal units. If the cost per meal unit is $2, your share would be $25.</p>
          </Card.Body>
        </Card>
        
        <Card className="mb-4">
          <Card.Header>
            <h5 className="mb-0">Month Summary</h5>
          </Card.Header>
          <Card.Body>
            <Row>
              <Col md={4}>
                <p><strong>Total Meal Expense:</strong> {formatCurrency(totalMealExpense)}</p>
              </Col>
              <Col md={4}>
                <p><strong>Total Meal Units:</strong> {totalMealUnits.toFixed(1)}</p>
              </Col>
              <Col md={4}>
                <p><strong>Cost Per Meal Unit:</strong> {formatCurrency(costPerMealUnit)}</p>
              </Col>
            </Row>
          </Card.Body>
        </Card>
        
        <Card>
          <Card.Header>
            <h5 className="mb-0">Member Shares</h5>
          </Card.Header>
          <Card.Body>
            {userShares.length === 0 ? (
              <Alert variant="info">No member share data available.</Alert>
            ) : (
              <Table responsive striped hover>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Meal Units</th>
                    <th>Share</th>
                    <th>Paid</th>
                    <th>Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {userShares.map(share => (
                    <tr key={share.user_id || Math.random().toString()}>
                      <td>{share.name || 'Unknown'}</td>
                      <td>{(share.meal_units || 0).toFixed(1)}</td>
                      <td>{formatCurrency(share.share || 0)}</td>
                      <td>{formatCurrency(share.paid || 0)}</td>
                      <td className={(share.balance || 0) > 0 ? 'text-success' : (share.balance || 0) < 0 ? 'text-danger' : ''}>
                        {formatCurrency(share.balance || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card.Body>
        </Card>
      </>
    );
  };

  if (loading && !house) {
    return (
      <Container className="mt-4 text-center">
        <Spinner animation="border" />
        <p>Loading...</p>
      </Container>
    );
  }

  return (
    <Container className="mt-4">
      <Row className="mb-4">
        <Col>
          <h2>
            {house?.name || 'House'} Meal Attendance
            <Link to={`/houses/${id}`} className="btn btn-outline-secondary btn-sm ms-3">
              Back to House
            </Link>
          </h2>
          {error && <Alert variant="danger">{error}</Alert>}
        </Col>
      </Row>

      <Row className="mb-4">
        <Col md={6}>
          <Form.Group>
            <Form.Label>Select Month</Form.Label>
            <Form.Control
              type="month"
              value={`${year}-${month.toString().padStart(2, '0')}`}
              onChange={(e) => {
                const [y, m] = e.target.value.split('-');
                setYear(parseInt(y));
                setMonth(parseInt(m));
              }}
            />
          </Form.Group>
        </Col>
      </Row>

      <Tabs
        activeKey={activeTab}
        onSelect={handleTabChange}
        className="mb-4"
      >
        <Tab eventKey="myAttendance" title="My Attendance">
          <Card>
            <Card.Header>
              <h4 className="mb-0">My Meal Attendance</h4>
            </Card.Header>
            <Card.Body>
              {loading ? (
                <div className="text-center py-4">
                  <Spinner animation="border" />
                  <p>Loading attendance data...</p>
                </div>
              ) : (
                renderMyAttendanceCalendar()
            )}
            </Card.Body>
          </Card>
        </Tab>
        
        <Tab eventKey="houseAttendance" title="House Attendance">
          <Card>
            <Card.Header>
              <h4 className="mb-0">House Meal Attendance</h4>
            </Card.Header>
            <Card.Body>
              {loading ? (
                <div className="text-center py-4">
                  <Spinner animation="border" />
                  <p>Loading house attendance data...</p>
                </div>
              ) : (
                renderHouseAttendance()
              )}
            </Card.Body>
          </Card>
        </Tab>
        
        <Tab eventKey="summary" title="Summary">
          {loading ? (
            <div className="text-center py-4">
              <Spinner animation="border" />
              <p>Loading summary data...</p>
            </div>
          ) : (
            renderSummary()
          )}
        </Tab>
      </Tabs>
    </Container>
  );
};

export default MealAttendance; 