import React, { useState, useEffect, useMemo } from 'react';
import TodoForm from './components/TodoForm';
import TodoList from './components/TodoList';
import TodoFilter from './components/TodoFilter';
import todoService from './services/todoService';
import './App.css';

function App() {
  const [todos, setTodos] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Add loading states for individual operations
  const [operationLoading, setOperationLoading] = useState({
    add: false,
    toggle: new Set(),
    delete: new Set(),
    edit: new Set(),
    clearCompleted: false
  });

  // Load todos on mount
  useEffect(() => {
    loadTodos();
  }, []);

  const loadTodos = async () => {
    try {
      setLoading(true);
      const data = await todoService.getAllTodos();
      // Ensure todos are valid objects with at least _id and completed
      const validTodos = Array.isArray(data)
        ? data
            .filter(todo => todo && typeof todo === 'object' && todo._id)
            .map(todo => ({
              ...todo,
              completed: typeof todo.completed === 'boolean' ? todo.completed : false
            }))
        : [];
      setTodos(validTodos);
      setError(null);
    } catch (err) {
      setError(err.message);
      console.error('Error loading todos:', err);
      setTodos([]);
    } finally {
      setLoading(false);
    }
  };

  // Helper function to update operation loading state
  const updateOperationLoading = (operation, id, isLoading) => {
    setOperationLoading(prev => {
      if (operation === 'add' || operation === 'clearCompleted') {
        return { ...prev, [operation]: isLoading };
      } else {
        const newSet = new Set(prev[operation]);
        if (isLoading) {
          newSet.add(id);
        } else {
          newSet.delete(id);
        }
        return { ...prev, [operation]: newSet };
      }
    });
  };

  // Add new todo
  const addTodo = async (text) => {
    // Validate input
    const trimmedText = text?.trim();
    if (!trimmedText) {
      setError('Todo text cannot be empty');
      return;
    }

    // Check for duplicates
    if (todos.some(todo => todo.text?.toLowerCase() === trimmedText.toLowerCase())) {
      setError('A todo with this text already exists');
      return;
    }

    try {
      updateOperationLoading('add', null, true);
      
      const newTodo = await todoService.createTodo(trimmedText);
      
      // The service now handles normalization, so this should be reliable
      if (!newTodo || !newTodo._id) {
        throw new Error("Service returned invalid todo object");
      }

      setTodos((prev) => [newTodo, ...(Array.isArray(prev) ? prev : [])]);
      setError(null);
      
    } catch (err) {
      console.error("Error adding todo:", err);
      
      // Check for specific error types
      if (err.message.includes('Cannot connect to server')) {
        setError('Cannot connect to server. Please check if your backend is running on port 3001.');
      } else if (err.message.includes('timeout')) {
        setError('Request timed out. Please try again.');
      } else if (err.code === 'ECONNREFUSED') {
        setError('Backend server is not responding. Please start your Node.js server.');
      } else {
        setError(`Failed to add todo: ${err.message}`);
      }
    } finally {
      updateOperationLoading('add', null, false);
    }
  };

  // Toggle todo
  const toggleTodo = async (id) => {
    if (operationLoading.toggle.has(id)) return; // Prevent double-clicks

    try {
      updateOperationLoading('toggle', id, true);
      const todoToUpdate = todos.find(todo => todo._id === id);
      if (!todoToUpdate) {
        throw new Error('Todo not found');
      }

      const newCompletedState = !todoToUpdate.completed;
      const updatedTodo = await todoService.updateTodo(id, { 
        completed: newCompletedState 
      });
      
      // Handle case where backend returns undefined or invalid response
      if (!updatedTodo || typeof updatedTodo !== 'object') {
        console.warn('Backend returned invalid response, using optimistic update');
        // Optimistic update - use the local state we expect
        setTodos(prev => prev.map(todo => 
          todo._id === id 
            ? { ...todo, completed: newCompletedState }
            : todo
        ));
      } else {
        // Use backend response but with fallbacks
        const safeTodo = {
          ...todoToUpdate, // Start with current todo
          ...updatedTodo,  // Override with backend response
          _id: updatedTodo._id || id, // Ensure ID is preserved
          completed: typeof updatedTodo.completed === 'boolean' 
            ? updatedTodo.completed 
            : newCompletedState // Fallback to expected state
        };
        
        setTodos(prev => prev.map(todo => (todo._id === id ? safeTodo : todo)));
      }
      
      setError(null);
    } catch (err) {
      setError(`Failed to toggle todo: ${err.message}`);
      console.error('Error toggling todo:', err);
      
      // Log additional debugging info
      console.error('Todo ID:', id);
      console.error('Current todos:', todos);
      console.error('Todo to update:', todos.find(todo => todo._id === id));
    } finally {
      updateOperationLoading('toggle', id, false);
    }
  };

  // Delete todo
  const deleteTodo = async (id) => {
    if (operationLoading.delete.has(id)) return; // Prevent double-clicks

    try {
      updateOperationLoading('delete', id, true);
      await todoService.deleteTodo(id);
      setTodos(prev => prev.filter(todo => todo._id !== id));
      setError(null);
    } catch (err) {
      setError(`Failed to delete todo: ${err.message}`);
      console.error('Error deleting todo:', err);
    } finally {
      updateOperationLoading('delete', id, false);
    }
  };

  // Edit todo
  const editTodo = async (id, newText) => {
    const trimmedText = newText?.trim();
    if (!trimmedText) {
      setError('Todo text cannot be empty');
      return;
    }

    if (operationLoading.edit.has(id)) return; // Prevent double-clicks

    try {
      updateOperationLoading('edit', id, true);
      const todoToUpdate = todos.find(todo => todo._id === id);
      if (!todoToUpdate) {
        throw new Error('Todo not found');
      }

      const updatedTodo = await todoService.updateTodo(id, { text: trimmedText });
      
      // Handle invalid backend response
      if (!updatedTodo || typeof updatedTodo !== 'object') {
        console.warn('Backend returned invalid response for edit, using optimistic update');
        setTodos(prev =>
          prev.map(todo => (todo._id === id ? { ...todo, text: trimmedText } : todo))
        );
      } else {
        setTodos(prev =>
          prev.map(todo => (todo._id === id 
            ? { ...todo, text: updatedTodo.text || trimmedText }
            : todo))
        );
      }
      
      setError(null);
    } catch (err) {
      setError(`Failed to edit todo: ${err.message}`);
      console.error('Error editing todo:', err);
    } finally {
      updateOperationLoading('edit', id, false);
    }
  };

  // Clear completed
  const clearCompleted = async () => {
    if (operationLoading.clearCompleted) return; // Prevent double-clicks

    try {
      updateOperationLoading('clearCompleted', null, true);
      await todoService.clearCompleted();
      setTodos(prev => prev.filter(todo => !todo.completed));
      setError(null);
    } catch (err) {
      setError(`Failed to clear completed todos: ${err.message}`);
      console.error('Error clearing completed todos:', err);
    } finally {
      updateOperationLoading('clearCompleted', null, false);
    }
  };

  // Filtered todos
  const filteredTodos = useMemo(() => {
    const todosArray = Array.isArray(todos) ? todos : [];
    return todosArray
      .filter(todo => todo && typeof todo === 'object')
      .filter(todo => {
        if (filter === 'active') return !todo.completed;
        if (filter === 'completed') return todo.completed;
        return true;
      });
  }, [todos, filter]);

  // Counts
  const todosArray = Array.isArray(todos) ? todos : [];
  const completedCount = todosArray.filter(todo => todo.completed).length;
  const activeCount = todosArray.length - completedCount;

  if (loading) {
    return (
      <div className="app">
        <div className="loading">Loading todos...</div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Todo List</h1>
      </header>

      <main className="app-main">
        {error && (
          <div className="error-message">
            {error}
            <button 
              onClick={() => {
                setError(null);
                loadTodos();
              }} 
              className="retry-button"
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Retry'}
            </button>
          </div>
        )}

        <TodoForm 
          onSubmit={addTodo} 
          isLoading={operationLoading.add}
        />

        <div className="todo-stats">
          <span>{activeCount} active, {completedCount} completed</span>
          {completedCount > 0 && (
            <button 
              onClick={clearCompleted} 
              className="clear-completed"
              disabled={operationLoading.clearCompleted}
            >
              {operationLoading.clearCompleted ? 'Clearing...' : 'Clear Completed'}
            </button>
          )}
        </div>

        <TodoFilter 
          currentFilter={filter} 
          onFilterChange={setFilter} 
        />

        <TodoList
          todos={filteredTodos}
          onToggle={toggleTodo}
          onDelete={deleteTodo}
          onEdit={editTodo}
          operationLoading={operationLoading}
        />

        {todosArray.length === 0 && !loading && (
          <div className="empty-state">
            <p>No todos yet. Add one above to get started!</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;