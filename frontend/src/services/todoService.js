import axios from 'axios';

const API_URL = 'http://localhost:3001/api/todos';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second timeout
});

// Add request/response interceptors for debugging
api.interceptors.request.use(
  (config) => {
    console.log('API Request:', config.method?.toUpperCase(), config.url, config.data);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.status, response.data);
    return response;
  },
  (error) => {
    console.error('API Response Error:', error.response?.status, error.response?.data);
    return Promise.reject(error);
  }
);

// API service methods
const todoService = {
  // Get all todos
  getAllTodos: async () => {
    try {
      const response = await api.get('/');
      console.log('getAllTodos response:', response.data);
      
      // Handle different response structures
      if (response.data.todos) {
        return response.data.todos;
      } else if (Array.isArray(response.data)) {
        return response.data;
      } else if (response.data.data && Array.isArray(response.data.data)) {
        return response.data.data;
      } else {
        console.warn('Unexpected response structure for getAllTodos:', response.data);
        return [];
      }
    } catch (error) {
      console.error('getAllTodos error:', error);
      throw new Error(error.response?.data?.message || error.message || 'Error fetching todos');
    }
  },

  // Create new todo
  createTodo: async (text) => {
    try {
      if (!text || !text.trim()) {
        throw new Error('Todo text is required');
      }

      const response = await api.post('/', { text: text.trim() });
      console.log('createTodo response:', response.data);
      
      // Handle different response structures
      let todoData;
      if (response.data.data) {
        todoData = response.data.data;
      } else if (response.data.todo) {
        todoData = response.data.todo;
      } else if (response.data._id || response.data.id) {
        // Response itself is the todo
        todoData = response.data;
      } else {
        console.warn('Unexpected response structure for createTodo:', response.data);
        throw new Error('Invalid response format from server');
      }

      // Validate the todo object
      if (!todoData || typeof todoData !== 'object') {
        throw new Error('Server returned invalid todo data');
      }

      if (!todoData._id && !todoData.id) {
        console.warn('Todo missing ID field:', todoData);
        throw new Error('Server returned todo without ID');
      }

      // Normalize the todo object
      const normalizedTodo = {
        _id: todoData._id || todoData.id,
        text: todoData.text || text.trim(),
        completed: Boolean(todoData.completed),
        createdAt: todoData.createdAt,
        updatedAt: todoData.updatedAt
      };

      console.log('Normalized todo:', normalizedTodo);
      return normalizedTodo;
    } catch (error) {
      console.error('createTodo error:', error);
      
      if (error.code === 'ECONNREFUSED' || error.code === 'NETWORK_ERROR') {
        throw new Error('Cannot connect to server. Please check if the backend is running on port 3001.');
      }
      
      throw new Error(error.response?.data?.message || error.message || 'Error creating todo');
    }
  },

  // Update todo
  updateTodo: async (id, updates) => {
    try {
      if (!id) {
        throw new Error('Todo ID is required');
      }

      const response = await api.put(`/${id}`, updates);
      console.log('updateTodo response:', response.data);
      
      // Handle different response structures
      let todoData;
      if (response.data.data) {
        todoData = response.data.data;
      } else if (response.data.todo) {
        todoData = response.data.todo;
      } else if (response.data._id || response.data.id) {
        todoData = response.data;
      } else {
        console.warn('Unexpected response structure for updateTodo:', response.data);
        // Return a minimal valid response for optimistic updates
        return { _id: id, ...updates };
      }

      // Validate and normalize
      if (!todoData || typeof todoData !== 'object') {
        console.warn('Invalid todo data from update:', todoData);
        return { _id: id, ...updates };
      }

      const normalizedTodo = {
        _id: todoData._id || todoData.id || id,
        text: todoData.text,
        completed: Boolean(todoData.completed),
        createdAt: todoData.createdAt,
        updatedAt: todoData.updatedAt
      };

      return normalizedTodo;
    } catch (error) {
      console.error('updateTodo error:', error);
      throw new Error(error.response?.data?.message || error.message || 'Error updating todo');
    }
  },

  // Delete todo
  deleteTodo: async (id) => {
    try {
      if (!id) {
        throw new Error('Todo ID is required');
      }

      const response = await api.delete(`/${id}`);
      console.log('deleteTodo response:', response.data);
      return response.data;
    } catch (error) {
      console.error('deleteTodo error:', error);
      throw new Error(error.response?.data?.message || error.message || 'Error deleting todo');
    }
  },

  // Clear completed todos
  clearCompleted: async () => {
    try {
      const response = await api.delete('/completed');
      console.log('clearCompleted response:', response.data);
      return response.data;
    } catch (error) {
      console.error('clearCompleted error:', error);
      throw new Error(error.response?.data?.message || error.message || 'Error clearing completed todos');
    }
  }
};

export default todoService;