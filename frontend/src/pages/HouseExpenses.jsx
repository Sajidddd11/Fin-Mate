import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  Container, Row, Col, Card, Button, Table, Form, 
  Modal, Spinner, Badge, Alert, Tabs, Tab 
} from 'react-bootstrap';
import { 
  getExpenseTransactions, createExpenseTransaction, 
  updateExpenseTransaction, deleteExpenseTransaction,
  getExpenseSummary, getHouseById
} from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const HouseExpenses = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [expenses, setExpenses] = useState([]);
  const [house, setHouse] = useState(null);
  const [summary, setSummary] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [currentExpense, setCurrentExpense] = useState({
    amount: '',
    description: '',
    expense_date: new Date().toISOString().split('T')[0],
    is_meal: false,
    category: ''
  });
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('expenses');

  console.log('HouseExpenses component rendering with ID:', id);
  console.log('Current user:', user);

  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log('Starting to fetch data for house ID:', id);
        setLoading(true);
        
        // Only attempt API calls if id exists
        if (id) {
          console.log('House ID exists, making API calls');
          
          // Use Promise.allSettled instead of Promise.all to handle partial failures
          const [expensesResult, houseResult, summaryResult] = await Promise.allSettled([
            getExpenseTransactions(id),
            getHouseById(id),
            getExpenseSummary(id)
          ]);
          
          console.log('API calls completed with results:', {
            expensesStatus: expensesResult.status,
            houseStatus: houseResult.status,
            summaryStatus: summaryResult.status
          });
          
          // Handle expenses data
          if (expensesResult.status === 'fulfilled') {
            console.log('Expenses data received:', expensesResult.value);
            // Extract the data property from the response
            const expensesData = expensesResult.value.data;
            // Ensure expenses is always an array
            if (Array.isArray(expensesData)) {
              setExpenses(expensesData);
            } else {
              console.error('Expenses data is not an array:', expensesData);
              setExpenses([]);  // Set to empty array if not an array
              setError(prev => prev || 'Invalid expense data format received.');
            }
          } else {
            console.error('Error fetching expenses:', expensesResult.reason);
            setExpenses([]);  // Set to empty array on error
            setError(prev => prev || 'Failed to load expense data.');
          }
          
          // Handle house data
          if (houseResult.status === 'fulfilled') {
            console.log('House data received:', houseResult.value);
            setHouse(houseResult.value.data);
          } else {
            console.error('Error fetching house:', houseResult.reason);
            // Only redirect on 403 or 404 for house data specifically
            if (houseResult.reason?.response?.status === 403 || 
                houseResult.reason?.response?.status === 404) {
              console.log('Redirecting to /houses due to house data error');
              navigate('/houses');
              return;
            }
            setError(prev => prev || 'Failed to load house data.');
          }
          
          // Handle summary data
          if (summaryResult.status === 'fulfilled') {
            console.log('Summary data received:', summaryResult.value);
            // Ensure summary has valid structure with arrays
            const summaryData = summaryResult.value.data || {};
            
            // Make sure member_balances is an array
            if (!summaryData.member_balances || !Array.isArray(summaryData.member_balances)) {
              console.error('Summary member_balances is not an array:', summaryData.member_balances);
              summaryData.member_balances = [];
            }
            
            // Make sure settlements is an array
            if (!summaryData.settlements || !Array.isArray(summaryData.settlements)) {
              console.error('Summary settlements is not an array:', summaryData.settlements);
              summaryData.settlements = [];
            }
            
            setSummary(summaryData);
          } else {
            console.error('Error fetching summary:', summaryResult.reason);
            // Initialize with empty arrays to prevent rendering errors
            setSummary({
              member_balances: [],
              settlements: []
            });
            setError(prev => prev || 'Failed to load summary data.');
          }
          
          // If we got here, we have at least some data to display
          if (!error) {
            setError(null);
          }
        } else {
          console.log('No house ID provided, redirecting to /houses');
          setError('Invalid house ID');
          // Redirect to houses list if ID is invalid
          navigate('/houses');
        }
      } catch (err) {
        console.error('Error fetching data:', err);
        setExpenses([]);  // Set to empty array on error
        setError('Failed to load data. Please try again later.');
        
        // Only redirect on 403 or 404 errors for the house itself
        if (err.response && 
            (err.response.status === 403 || err.response.status === 404) && 
            err.response.config?.url?.includes(`/houses/${id}`)) {
          console.log('Redirecting to /houses due to error response');
          navigate('/houses');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, navigate]);

  const handleClose = () => {
    setShowModal(false);
    setCurrentExpense({
      amount: '',
      description: '',
      expense_date: new Date().toISOString().split('T')[0],
      is_meal: false,
      category: ''
    });
  };

  const handleShow = (expense = null) => {
    if (expense) {
      setCurrentExpense({
        id: expense.id,
        amount: expense.amount,
        description: expense.description || '',
        expense_date: expense.expense_date,
        is_meal: expense.is_meal || false,
        category: expense.category || ''
      });
    }
    setShowModal(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setCurrentExpense({
      ...currentExpense,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      
      const expenseData = {
        amount: parseFloat(currentExpense.amount),
        description: currentExpense.description,
        expense_date: currentExpense.expense_date,
        is_meal: currentExpense.is_meal,
        category: currentExpense.category
      };

      let updatedExpense;
      
      if (currentExpense.id) {
        // Update existing expense
        updatedExpense = await updateExpenseTransaction(
          id, 
          currentExpense.id, 
          expenseData
        );
        
        setExpenses(expenses.map(expense => 
          expense.id === currentExpense.id ? updatedExpense : expense
        ));
      } else {
        // Create new expense
        updatedExpense = await createExpenseTransaction(id, expenseData);
        setExpenses([updatedExpense, ...expenses]);
      }

      // Refresh summary data
      const summaryData = await getExpenseSummary(id);
      setSummary(summaryData);
      
      handleClose();
    } catch (err) {
      console.error('Error saving expense:', err);
      setError('Failed to save expense. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (expenseId) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) {
      return;
    }
    
    try {
      setLoading(true);
      await deleteExpenseTransaction(id, expenseId);
      setExpenses(expenses.filter(expense => expense.id !== expenseId));
      
      // Refresh summary data
      const summaryData = await getExpenseSummary(id);
      setSummary(summaryData);
    } catch (err) {
      console.error('Error deleting expense:', err);
      setError('Failed to delete expense. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const renderExpenseTable = () => {
    // Ensure expenses is always treated as an array
    const expensesArray = Array.isArray(expenses) ? expenses : [];
    
    if (loading) {
      return <div className="text-center p-5"><Spinner animation="border" /></div>;
    }
    
    if (!expensesArray.length) {
      return <div className="text-center p-3">No expenses found. Add your first expense!</div>;
    }

    return (
      <Table striped hover responsive>
        <thead>
          <tr>
            <th>Date</th>
            <th>Description</th>
            <th>Amount</th>
            <th>Type</th>
            <th>Created By</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {expensesArray.map(expense => (
            <tr key={expense.id}>
              <td>{expense.expense_date ? new Date(expense.expense_date).toLocaleDateString() : 'Invalid Date'}</td>
              <td>{expense.description || '-'}</td>
              <td>${parseFloat(expense.amount || 0).toFixed(2)}</td>
              <td>
                <Badge bg={expense.is_meal ? 'info' : 'secondary'}>
                  {expense.is_meal ? 'Meal' : 'Regular'}
                </Badge>
              </td>
              <td>{expense.creator?.name || 'Unknown'}</td>
              <td>
                <Button 
                  variant="outline-primary" 
                  size="sm" 
                  className="me-1"
                  onClick={() => handleShow(expense)}
                >
                  Edit
                </Button>
                <Button 
                  variant="outline-danger" 
                  size="sm"
                  onClick={() => handleDelete(expense.id)}
                >
                  Delete
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    );
  };

  if (loading && !expenses.length) {
    return (
      <Container className="mt-4 text-center">
        <Spinner animation="border" />
        <p>Loading expenses...</p>
      </Container>
    );
  }

  return (
    <Container fluid className="py-4">
      {error && <Alert variant="danger">{error}</Alert>}
      
      <Row className="mb-4">
        <Col>
          <div className="d-flex justify-content-between align-items-center">
            <h1 className="mb-0">House Expenses</h1>
            <Link to={`/houses/${id}`} className="btn btn-outline-secondary">
              Back to House
            </Link>
          </div>
        </Col>
      </Row>
      
      <Row>
        <Col>
          <Tabs
            activeKey={activeTab}
            onSelect={(k) => setActiveTab(k)}
            className="mb-4"
          >
            <Tab eventKey="expenses" title="Expenses">
              <Card>
                <Card.Header className="d-flex justify-content-between align-items-center">
                  <h5 className="mb-0">Expense Transactions</h5>
                  <Button variant="primary" onClick={() => handleShow()}>
                    Add Expense
                  </Button>
                </Card.Header>
                <Card.Body>
                  {renderExpenseTable()}
                </Card.Body>
              </Card>
            </Tab>
            <Tab eventKey="balances" title="Balances">
              <Card>
                <Card.Header>
                  <h5 className="mb-0">Member Balances</h5>
                </Card.Header>
                <Card.Body>
                  {loading ? (
                    <div className="text-center p-5"><Spinner animation="border" /></div>
                  ) : !summary || !Array.isArray(summary.member_balances) || summary.member_balances.length === 0 ? (
                    <p className="text-center">No balance data available.</p>
                  ) : (
                    <Table striped hover responsive>
                      <thead>
                        <tr>
                          <th>Member</th>
                          <th>Balance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.member_balances.map((member) => (
                          <tr key={member.user_id}>
                            <td>{member.name}</td>
                            <td className={member.balance > 0 ? 'text-success' : member.balance < 0 ? 'text-danger' : ''}>
                              {formatCurrency(member.balance)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </Card.Body>
              </Card>
              
              <Card className="mt-4">
                <Card.Header>
                  <h5 className="mb-0">Settlements</h5>
                </Card.Header>
                <Card.Body>
                  {loading ? (
                    <div className="text-center p-5"><Spinner animation="border" /></div>
                  ) : !summary || !Array.isArray(summary.settlements) || summary.settlements.length === 0 ? (
                    <p className="text-center">No settlements needed.</p>
                  ) : (
                    <Table striped hover responsive>
                      <thead>
                        <tr>
                          <th>From</th>
                          <th>To</th>
                          <th>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.settlements.map((settlement, index) => (
                          <tr key={index}>
                            <td>{settlement.from_name}</td>
                            <td>{settlement.to_name}</td>
                            <td>{formatCurrency(settlement.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </Card.Body>
              </Card>
            </Tab>
          </Tabs>
        </Col>
      </Row>
      
      <Modal show={showModal} onHide={handleClose}>
        <Modal.Header closeButton>
          <Modal.Title>{currentExpense.id ? 'Edit Expense' : 'Add Expense'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Amount</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                name="amount"
                value={currentExpense.amount}
                onChange={handleChange}
                required
              />
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>Description</Form.Label>
              <Form.Control
                type="text"
                name="description"
                value={currentExpense.description}
                onChange={handleChange}
              />
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>Date</Form.Label>
              <Form.Control
                type="date"
                name="expense_date"
                value={currentExpense.expense_date}
                onChange={handleChange}
                required
              />
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Check
                type="checkbox"
                label="Is Meal Expense"
                name="is_meal"
                checked={currentExpense.is_meal}
                onChange={handleChange}
              />
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>Category</Form.Label>
              <Form.Control
                as="select"
                name="category"
                value={currentExpense.category || ''}
                onChange={handleChange}
              >
                <option value="">Select Category</option>
                <option value="groceries">Groceries</option>
                <option value="utilities">Utilities</option>
                <option value="rent">Rent</option>
                <option value="internet">Internet</option>
                <option value="cleaning">Cleaning</option>
                <option value="other">Other</option>
              </Form.Control>
            </Form.Group>
            
            <div className="d-flex justify-content-end">
              <Button variant="secondary" className="me-2" onClick={handleClose}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                {currentExpense.id ? 'Update' : 'Create'}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </Container>
  );
};

export default HouseExpenses; 