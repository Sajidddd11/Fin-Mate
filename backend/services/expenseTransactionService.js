/**
 * Expense Transaction Service
 * Handles all business logic related to the ledger-based expense transaction system
 */
class ExpenseTransactionService {
  constructor(supabase) {
    this.supabase = supabase;
  }

  /**
   * Check if a user is a member of a house
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @returns {Promise<boolean>} - True if user is a member
   */
  async isHouseMember(houseId, userId) {
    try {
      const { data, error } = await this.supabase
        .from('house_members')
        .select('id')
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .single();

      return !error && !!data;
    } catch (error) {
      console.error('Error checking house membership:', error);
      return false;
    }
  }

  /**
   * Check if a user is an admin of a house
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @returns {Promise<boolean>} - True if user is an admin
   */
  async isHouseAdmin(houseId, userId) {
    try {
      const { data, error } = await this.supabase
        .from('house_members')
        .select('id')
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .eq('is_admin', true)
        .single();

      return !error && !!data;
    } catch (error) {
      console.error('Error checking admin status:', error);
      return false;
    }
  }

  /**
   * Get all expense transactions for a house
   * @param {string} houseId - House ID
   * @returns {Promise<Array>} - List of expense transactions
   */
  async getExpenseTransactions(houseId) {
    try {
      const { data, error } = await this.supabase
        .from('house_expense_transactions')
        .select(`
          *,
          creator:created_by(id, name, email)
        `)
        .eq('house_id', houseId)
        .order('expense_date', { ascending: false });

      if (error) {
        console.error('Error fetching expense transactions:', error);
        return []; // Return empty array on error
      }

      // Ensure data is an array
      if (!Array.isArray(data)) {
        console.error('Expense transactions data is not an array:', data);
        return []; // Return empty array if not an array
      }

      return data;
    } catch (error) {
      console.error('Error in getExpenseTransactions:', error);
      return []; // Return empty array on any error
    }
  }

  /**
   * Create a new expense transaction
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @param {Object} expenseData - Expense data
   * @returns {Promise<Object>} - Created expense transaction
   */
  async createExpenseTransaction(houseId, userId, expenseData) {
    try {
      const { amount, description, is_meal, expense_date, category, receipt_url } = expenseData;

      // Validate required fields
      if (!amount || amount <= 0) {
        throw { status: 400, message: 'Valid amount is required' };
      }

      // Check if user is a member of this house
      const isMember = await this.isHouseMember(houseId, userId);
      if (!isMember) {
        throw { status: 403, message: 'You are not a member of this house' };
      }

      console.log('Creating expense transaction:', {
        house_id: houseId,
        created_by: userId,
        amount,
        description: description || '',
        is_meal: is_meal || false,
        expense_date: expense_date || new Date().toISOString().split('T')[0],
        category,
        receipt_url
      });

      // Create expense transaction
      const { data, error } = await this.supabase
        .from('house_expense_transactions')
        .insert([{
          house_id: houseId,
          created_by: userId,
          amount,
          description: description || '',
          is_meal: is_meal || false,
          expense_date: expense_date || new Date().toISOString().split('T')[0],
          category,
          receipt_url
        }])
        .select(`
          *,
          creator:created_by(id, name, email)
        `)
        .single();

      if (error) {
        console.error('Error creating expense transaction:', error);
        throw { status: 500, message: 'Failed to create expense transaction', details: error };
      }

      return data;
    } catch (error) {
      console.error('Error in createExpenseTransaction:', error);
      throw error;
    }
  }

  /**
   * Update an expense transaction
   * @param {string} houseId - House ID
   * @param {string} expenseId - Expense transaction ID
   * @param {string} userId - User ID
   * @param {Object} expenseData - Expense data
   * @returns {Promise<Object>} - Updated expense transaction
   */
  async updateExpenseTransaction(houseId, expenseId, userId, expenseData) {
    try {
      const { amount, description, is_meal, expense_date, category, receipt_url } = expenseData;

      // Get the expense transaction
      const { data: expense, error: expenseError } = await this.supabase
        .from('house_expense_transactions')
        .select('*')
        .eq('id', expenseId)
        .eq('house_id', houseId)
        .single();

      if (expenseError || !expense) {
        throw { status: 404, message: 'Expense transaction not found' };
      }

      // Check if user is the creator or an admin
      if (expense.created_by !== userId) {
        const isAdmin = await this.isHouseAdmin(houseId, userId);
        if (!isAdmin) {
          throw { status: 403, message: 'You can only update your own expense transactions' };
        }
      }

      // Update expense transaction
      const { data, error } = await this.supabase
        .from('house_expense_transactions')
        .update({
          amount: amount || expense.amount,
          description: description !== undefined ? description : expense.description,
          is_meal: is_meal !== undefined ? is_meal : expense.is_meal,
          expense_date: expense_date || expense.expense_date,
          category: category !== undefined ? category : expense.category,
          receipt_url: receipt_url !== undefined ? receipt_url : expense.receipt_url
        })
        .eq('id', expenseId)
        .select()
        .single();

      if (error) {
        throw { status: 500, message: 'Failed to update expense transaction', details: error };
      }

      return data;
    } catch (error) {
      console.error('Error in updateExpenseTransaction:', error);
      throw error;
    }
  }

  /**
   * Delete an expense transaction
   * @param {string} houseId - House ID
   * @param {string} expenseId - Expense transaction ID
   * @param {string} userId - User ID
   * @returns {Promise<Object>} - Result
   */
  async deleteExpenseTransaction(houseId, expenseId, userId) {
    try {
      // Get the expense transaction
      const { data: expense, error: expenseError } = await this.supabase
        .from('house_expense_transactions')
        .select('*')
        .eq('id', expenseId)
        .eq('house_id', houseId)
        .single();

      if (expenseError || !expense) {
        throw { status: 404, message: 'Expense transaction not found' };
      }

      // Check if user is the creator or an admin
      if (expense.created_by !== userId) {
        const isAdmin = await this.isHouseAdmin(houseId, userId);
        if (!isAdmin) {
          throw { status: 403, message: 'You can only delete your own expense transactions' };
        }
      }

      // Delete expense transaction
      const { error: deleteError } = await this.supabase
        .from('house_expense_transactions')
        .delete()
        .eq('id', expenseId);

      if (deleteError) {
        throw { status: 500, message: 'Failed to delete expense transaction', details: deleteError };
      }

      return { message: 'Expense transaction deleted successfully' };
    } catch (error) {
      console.error('Error in deleteExpenseTransaction:', error);
      throw error;
    }
  }

  /**
   * Get member balances for a house
   * @param {string} houseId - House ID
   * @returns {Promise<Array>} - List of member balances
   */
  async getMemberBalances(houseId) {
    try {
      console.log(`Getting member balances for house: ${houseId}`);
      
      // Try to use the database function first
      try {
        const { data, error } = await this.supabase
          .rpc('get_house_member_balances', { house_id_param: houseId });

        if (error) {
          console.error('Error calling get_house_member_balances:', error);
          throw error; // This will be caught by the outer try/catch
        }

        console.log('Database function returned data:', JSON.stringify(data, null, 2));

        // Get user details
        const userIds = data.map(item => item.user_id);
        const { data: users, error: usersError } = await this.supabase
          .from('users')
          .select('id, name, email')
          .in('id', userIds);

        if (usersError) {
          console.error('Error fetching user details:', usersError);
          throw usersError;
        }

        // Ensure all values are valid numbers
        const safeParseFloat = (val) => {
          const num = parseFloat(val);
          return isNaN(num) ? 0 : parseFloat(num.toFixed(2));
        };
        
        // Combine balance data with user details
        const memberBalances = data.map(item => {
          const user = users.find(u => u.id === item.user_id);
          return {
            user_id: item.user_id,
            name: user ? user.name : 'Unknown',
            email: user ? user.email : '',
            balance: safeParseFloat(item.balance),
            total_spent: safeParseFloat(item.total_spent),
            total_share: safeParseFloat(item.total_share)
          };
        });

        console.log('Formatted member balances:', JSON.stringify(memberBalances, null, 2));

        return memberBalances;
      } catch (dbFunctionError) {
        // If the database function fails, fall back to the JavaScript implementation
        console.error('Function error, falling back to manual calculation:', dbFunctionError);
        
        // Get all house members
        const { data: members, error: membersError } = await this.supabase
          .from('house_members')
          .select('id, user_id, balance')
          .eq('house_id', houseId);

        if (membersError) {
          console.error('Error fetching house members:', membersError);
          return [];
        }
        
        console.log('House members:', JSON.stringify(members, null, 2));
        
        // Get all expense transactions for the house
        const { data: expenses, error: expensesError } = await this.supabase
          .from('house_expense_transactions')
          .select('*')
          .eq('house_id', houseId);
          
        if (expensesError) {
          console.error('Error fetching house expenses:', expensesError);
          return [];
        }
        
        console.log('House expenses:', JSON.stringify(expenses, null, 2));
        
        // Get user details
        const userIds = members.map(member => member.user_id);
        const { data: users, error: usersError } = await this.supabase
          .from('users')
          .select('id, name, email')
          .in('id', userIds);

        if (usersError) {
          console.error('Error fetching user details:', usersError);
          return [];
        }
        
        // Get house meal settings
        const { data: settings, error: settingsError } = await this.supabase
          .from('house_settings')
          .select('breakfast_factor, lunch_factor, dinner_factor')
          .eq('house_id', houseId)
          .single();
          
        const mealFactors = settings || { breakfast_factor: 1.0, lunch_factor: 1.0, dinner_factor: 1.0 };
        console.log('Meal factors:', mealFactors);
        
        // Separate meal expenses from regular expenses
        const mealExpenses = expenses.filter(expense => expense.is_meal);
        const regularExpenses = expenses.filter(expense => !expense.is_meal);
        
        // Calculate total meal expense
        const totalMealExpense = mealExpenses.reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0);
        console.log('Total meal expense:', totalMealExpense);
        
        // Calculate total regular expense
        const totalRegularExpense = regularExpenses.reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0);
        console.log('Total regular expense:', totalRegularExpense);
        
        // Get meal attendance for all users
        const { data: mealAttendance, error: attendanceError } = await this.supabase
          .from('meal_attendance')
          .select('*')
          .eq('house_id', houseId);
          
        if (attendanceError) {
          console.error('Error fetching meal attendance:', attendanceError);
          // Fall back to equal distribution if meal attendance can't be fetched
          console.warn('Falling back to equal distribution for meal expenses');
          
          // Calculate total spent per user
          const totalSpentByUser = {};
          expenses.forEach(expense => {
            if (!totalSpentByUser[expense.created_by]) {
              totalSpentByUser[expense.created_by] = 0;
            }
            totalSpentByUser[expense.created_by] += parseFloat(expense.amount || 0);
          });
          
          // Calculate total expenses and share per user
          const totalExpenses = expenses.reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0);
          const sharePerUser = members.length > 0 ? totalExpenses / members.length : 0;
          
          // Combine balance data with user details (fallback method)
          const memberBalances = members.map(member => {
            const user = users.find(u => u.id === member.user_id);
            const totalSpent = totalSpentByUser[member.user_id] || 0;
            // Balance = what they spent minus their share
            const balance = totalSpent - sharePerUser;
            
            return {
              user_id: member.user_id,
              name: user ? user.name : 'Unknown',
              email: user ? user.email : '',
              balance: parseFloat(balance.toFixed(2)),
              total_spent: parseFloat(totalSpent.toFixed(2)),
              total_share: parseFloat(sharePerUser.toFixed(2))
            };
          });
          
          return memberBalances;
        }
        
        // Calculate meal units per user
        const mealUnitsByUser = {};
        userIds.forEach(userId => mealUnitsByUser[userId] = 0);
        
        mealAttendance.forEach(record => {
          if (!mealUnitsByUser[record.user_id]) {
            mealUnitsByUser[record.user_id] = 0;
          }
          
          if (record.breakfast) {
            mealUnitsByUser[record.user_id] += parseFloat(mealFactors.breakfast_factor);
          }
          
          if (record.lunch) {
            mealUnitsByUser[record.user_id] += parseFloat(mealFactors.lunch_factor);
          }
          
          if (record.dinner) {
            mealUnitsByUser[record.user_id] += parseFloat(mealFactors.dinner_factor);
          }
        });
        
        // Calculate total meal units
        const totalMealUnits = Object.values(mealUnitsByUser).reduce((sum, units) => sum + units, 0);
        console.log('Total meal units:', totalMealUnits);
        
        // Calculate meal rate (cost per meal unit)
        const mealRate = totalMealUnits > 0 ? totalMealExpense / totalMealUnits : 0;
        console.log('Meal rate:', mealRate);
        
        // Calculate regular expense share per user
        const regularSharePerUser = members.length > 0 ? totalRegularExpense / members.length : 0;
        console.log('Regular share per user:', regularSharePerUser);
        
        // Calculate total spent per user
        const totalSpentByUser = {};
        expenses.forEach(expense => {
          if (!totalSpentByUser[expense.created_by]) {
            totalSpentByUser[expense.created_by] = 0;
          }
          totalSpentByUser[expense.created_by] += parseFloat(expense.amount || 0);
        });
        
        // Combine balance data with user details
        const memberBalances = members.map(member => {
          const userId = member.user_id;
          const user = users.find(u => u.id === userId);
          const totalSpent = totalSpentByUser[userId] || 0;
          
          // Calculate meal share based on attendance
          const mealUnits = parseFloat(mealUnitsByUser[userId] || 0);
          const mealShare = parseFloat((mealUnits * mealRate) || 0);
          
          // Calculate total share (meal share + regular share)
          const totalShare = parseFloat((mealShare + regularSharePerUser) || 0);
          
          // Balance = what they spent minus their share
          const balance = parseFloat((totalSpent - totalShare) || 0);
          
          // Ensure all values are valid numbers
          const safeParseFloat = (val) => {
            const num = parseFloat(val);
            return isNaN(num) ? 0 : parseFloat(num.toFixed(2));
          };
          
          return {
            user_id: userId,
            name: user ? user.name : 'Unknown',
            email: user ? user.email : '',
            balance: safeParseFloat(balance),
            total_spent: safeParseFloat(totalSpent),
            total_share: safeParseFloat(totalShare),
            meal_units: safeParseFloat(mealUnits),
            meal_share: safeParseFloat(mealShare),
            regular_share: safeParseFloat(regularSharePerUser)
          };
        });

        return memberBalances;
      }
    } catch (error) {
      console.error('Error in getMemberBalances:', error);
      return [];
    }
  }

  /**
   * Calculate settlement transactions for a house
   * @param {string} houseId - House ID
   * @returns {Promise<Array>} - List of settlement transactions
   */
  async calculateSettlements(houseId) {
    try {
      // Try to use the database function first
      try {
        const { data, error } = await this.supabase
          .rpc('calculate_settlements', { house_id_param: houseId });

        if (error) {
          console.error('Error calling calculate_settlements:', error);
          throw error; // This will be caught by the outer try/catch
        }

        // Get user details
        const userIds = [...new Set([
          ...data.map(item => item.from_user_id),
          ...data.map(item => item.to_user_id)
        ])];
        
        const { data: users, error: usersError } = await this.supabase
          .from('users')
          .select('id, name, email')
          .in('id', userIds);

        if (usersError) {
          console.error('Error fetching user details:', usersError);
          throw usersError;
        }

        // Combine settlement data with user details
        const settlements = data.map(item => {
          const fromUser = users.find(u => u.id === item.from_user_id);
          const toUser = users.find(u => u.id === item.to_user_id);
          
          return {
            from: item.from_user_id,
            from_name: fromUser ? fromUser.name : 'Unknown',
            to: item.to_user_id,
            to_name: toUser ? toUser.name : 'Unknown',
            amount: parseFloat(item.amount || 0)
          };
        });

        return settlements;
      } catch (dbFunctionError) {
        // If the database function fails, fall back to the JavaScript implementation
        console.error('Error in calculateSettlements, falling back to manual calculation:', dbFunctionError);
        
        // Get member balances first
        const memberBalances = await this.getMemberBalances(houseId);
        
        if (!Array.isArray(memberBalances) || memberBalances.length === 0) {
          return [];
        }
        
        // Sort members by balance (ascending)
        const sortedMembers = [...memberBalances].sort((a, b) => a.balance - b.balance);
        
        // Calculate settlements
        const settlements = [];
        let i = 0;  // index for negative balances (people who owe money)
        let j = sortedMembers.length - 1;  // index for positive balances (people who are owed money)
        
        while (i < j) {
          const debtor = sortedMembers[i];
          const creditor = sortedMembers[j];
          
          // Skip if balance is already zero or very close to zero
          if (Math.abs(debtor.balance) < 0.01) {
            i++;
            continue;
          }
          
          if (Math.abs(creditor.balance) < 0.01) {
            j--;
            continue;
          }
          
          // Negative balance means they owe money
          if (debtor.balance >= 0) {
            i++;
            continue;
          }
          
          // Positive balance means they are owed money
          if (creditor.balance <= 0) {
            j--;
            continue;
          }
          
          // Calculate the amount to settle
          const amount = Math.min(Math.abs(debtor.balance), creditor.balance);
          
          if (amount > 0.01) {  // Only add settlement if amount is significant
            settlements.push({
              from_user_id: debtor.user_id,
              from_name: debtor.name,
              to_user_id: creditor.user_id,
              to_name: creditor.name,
              amount: parseFloat(amount.toFixed(2))
            });
          }
          
          // Update balances
          debtor.balance += amount;
          creditor.balance -= amount;
          
          // If debtor's balance is settled, move to next debtor
          if (Math.abs(debtor.balance) < 0.01) {
            i++;
          }
          
          // If creditor's balance is settled, move to next creditor
          if (Math.abs(creditor.balance) < 0.01) {
            j--;
          }
        }
        
        return settlements;
      }
    } catch (error) {
      console.error('Error in calculateSettlements:', error);
      return [];
    }
  }

  /**
   * Get expense summary for a house
   * @param {string} houseId - House ID
   * @returns {Promise<Object>} - Expense summary
   */
  async getExpenseSummary(houseId) {
    try {
      // Initialize default response structure
      const defaultSummary = {
        total_balance: 0,
        member_balances: [],
        settlements: [],
        expense_totals: {
          total: 0,
          mealExpenses: 0,
          regularExpenses: 0
        }
      };
      
      // Get house members
      const { data: members, error: membersError } = await this.supabase
        .from('house_members')
        .select('id, user_id, balance')
        .eq('house_id', houseId);

      if (membersError) {
        console.error('Error fetching house members:', membersError);
        return defaultSummary;
      }
      
      // Get all expense transactions for the house
      const { data: expenses, error: expensesError } = await this.supabase
        .from('house_expense_transactions')
        .select('*')
        .eq('house_id', houseId);
        
      if (expensesError) {
        console.error('Error fetching house expenses:', expensesError);
        return defaultSummary;
      }
      
      // Get user details
      const userIds = members.map(member => member.user_id);
      const { data: users, error: usersError } = await this.supabase
        .from('users')
        .select('id, name, email')
        .in('id', userIds);

      if (usersError) {
        console.error('Error fetching user details:', usersError);
        return defaultSummary;
      }
      
      // Get house meal settings
      const { data: settings, error: settingsError } = await this.supabase
        .from('house_settings')
        .select('breakfast_factor, lunch_factor, dinner_factor')
        .eq('house_id', houseId)
        .single();
        
      const mealFactors = settings || { breakfast_factor: 1.0, lunch_factor: 1.0, dinner_factor: 1.0 };
      console.log('Meal factors:', mealFactors);
      
      // Separate meal expenses from regular expenses
      const mealExpenses = expenses.filter(expense => expense.is_meal);
      const regularExpenses = expenses.filter(expense => !expense.is_meal);
      
      // Calculate total meal expense
      const totalMealExpense = mealExpenses.reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0);
      console.log('Total meal expense:', totalMealExpense);
      
      // Calculate total regular expense
      const totalRegularExpense = regularExpenses.reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0);
      console.log('Total regular expense:', totalRegularExpense);
      
      // Get meal attendance for all users
      const { data: mealAttendance, error: attendanceError } = await this.supabase
        .from('meal_attendance')
        .select('*')
        .eq('house_id', houseId);
        
      if (attendanceError) {
        console.error('Error fetching meal attendance:', attendanceError);
        // Fall back to equal distribution if meal attendance can't be fetched
        console.warn('Falling back to equal distribution for meal expenses');
      }
      
      // Calculate meal units per user
      const mealUnitsByUser = {};
      userIds.forEach(userId => mealUnitsByUser[userId] = 0);
      
      if (mealAttendance && Array.isArray(mealAttendance)) {
        mealAttendance.forEach(record => {
          if (!mealUnitsByUser[record.user_id]) {
            mealUnitsByUser[record.user_id] = 0;
          }
          
          if (record.breakfast) {
            mealUnitsByUser[record.user_id] += parseFloat(mealFactors.breakfast_factor);
          }
          
          if (record.lunch) {
            mealUnitsByUser[record.user_id] += parseFloat(mealFactors.lunch_factor);
          }
          
          if (record.dinner) {
            mealUnitsByUser[record.user_id] += parseFloat(mealFactors.dinner_factor);
          }
        });
      }
      
      // Calculate total meal units
      const totalMealUnits = Object.values(mealUnitsByUser).reduce((sum, units) => sum + units, 0);
      console.log('Total meal units:', totalMealUnits);
      
      // Calculate meal rate (cost per meal unit)
      const mealRate = totalMealUnits > 0 ? totalMealExpense / totalMealUnits : 0;
      console.log('Meal rate:', mealRate);
      
      // Calculate regular expense share per user
      const regularSharePerUser = members.length > 0 ? totalRegularExpense / members.length : 0;
      console.log('Regular share per user:', regularSharePerUser);
      
      // Calculate total spent per user
      const totalSpentByUser = {};
      expenses.forEach(expense => {
        if (!totalSpentByUser[expense.created_by]) {
          totalSpentByUser[expense.created_by] = 0;
        }
        totalSpentByUser[expense.created_by] += parseFloat(expense.amount || 0);
      });
      
      // Ensure all values are valid numbers
      const safeParseFloat = (val) => {
        const num = parseFloat(val);
        return isNaN(num) ? 0 : parseFloat(num.toFixed(2));
      };
      
      // Combine balance data with user details
      const memberBalances = members.map(member => {
        const userId = member.user_id;
        const user = users.find(u => u.id === userId);
        const totalSpent = totalSpentByUser[userId] || 0;
        
        // Calculate meal share based on attendance
        const mealUnits = parseFloat(mealUnitsByUser[userId] || 0);
        const mealShare = parseFloat((mealUnits * mealRate) || 0);
        
        // Calculate total share (meal share + regular share)
        const totalShare = parseFloat((mealShare + regularSharePerUser) || 0);
        
        // Balance = what they spent minus their share
        const balance = parseFloat((totalSpent - totalShare) || 0);
        
        return {
          user_id: userId,
          name: user ? user.name : 'Unknown',
          email: user ? user.email : '',
          balance: safeParseFloat(balance),
          total_spent: safeParseFloat(totalSpent),
          total_share: safeParseFloat(totalShare),
          meal_units: safeParseFloat(mealUnits),
          meal_share: safeParseFloat(mealShare),
          non_meal_share: safeParseFloat(regularSharePerUser)
        };
      });
      
      // Calculate total balance (should be close to zero)
      const totalBalance = memberBalances.reduce((sum, member) => sum + member.balance, 0);
      
      // Calculate settlements
      let settlements = [];
      try {
        settlements = await this.calculateSettlements(houseId);
      } catch (settlementError) {
        console.error('Error in calculateSettlements:', settlementError);
        // Continue with empty array
      }

      // Get expense totals
      const expenseTotals = {
        total: expenses.length,
        mealExpenses: mealExpenses.length,
        regularExpenses: regularExpenses.length
      };

      return {
        total_balance: safeParseFloat(totalBalance),
        member_balances: Array.isArray(memberBalances) ? memberBalances : [],
        settlements: Array.isArray(settlements) ? settlements : [],
        expense_totals: expenseTotals,
        meal_data: {
          total_meal_expense: safeParseFloat(totalMealExpense),
          total_meal_units: safeParseFloat(totalMealUnits),
          meal_rate: safeParseFloat(mealRate)
        }
      };
    } catch (error) {
      console.error('Error in getExpenseSummary:', error);
      // Return a valid structure even on error
      return {
        total_balance: 0,
        member_balances: [],
        settlements: [],
        expense_totals: {
          total: 0,
          mealExpenses: 0,
          regularExpenses: 0
        },
        error_message: error.message || 'An error occurred while fetching summary data'
      };
    }
  }

  /**
   * Record a settlement transaction between two users
   * @param {string} houseId - House ID
   * @param {string} fromUserId - User ID of the person paying
   * @param {string} toUserId - User ID of the person receiving
   * @param {number} amount - Amount of the settlement
   * @param {string} description - Optional description
   * @returns {Promise<Object>} - Settlement transaction record
   */
  async recordSettlement(houseId, fromUserId, toUserId, amount, description = 'Settlement payment') {
    try {
      // Try to use the database function first
      try {
        const { data, error } = await this.supabase
          .rpc('record_settlement', { 
            house_id_param: houseId,
            from_user_id_param: fromUserId,
            to_user_id_param: toUserId,
            amount_param: amount,
            description_param: description
          });

        if (error) {
          console.error('Error calling record_settlement:', error);
          throw error; // This will be caught by the outer try/catch
        }

        return { 
          id: data,
          message: 'Settlement recorded successfully' 
        };
      } catch (dbFunctionError) {
        // If the database function fails, fall back to direct insert
        console.error('Error in recordSettlement, falling back to direct insert:', dbFunctionError);
        
        // Insert directly into ledger_transactions
        const { data, error } = await this.supabase
          .from('ledger_transactions')
          .insert([{
            house_id: houseId,
            user_id: fromUserId,
            transaction_type: 'settlement',
            amount: amount,
            description: description
          }])
          .select()
          .single();

        if (error) {
          throw { status: 500, message: 'Failed to record settlement', details: error };
        }

        return { 
          id: data.id,
          message: 'Settlement recorded successfully' 
        };
      }
    } catch (error) {
      console.error('Error in recordSettlement:', error);
      throw error;
    }
  }
}

module.exports = { ExpenseTransactionService }; 