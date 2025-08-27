import React, { useState } from 'react';

const TodoForm = ({ onSubmit }) => {
  const [input, setInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (input.trim() && !isSubmitting) {
      setIsSubmitting(true);
      try {
        await onSubmit(input.trim());
        setInput('');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="todo-form">
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="What needs to be done?"
        className="todo-input"
        maxLength={100}
        disabled={isSubmitting}
      />
      <button 
        type="submit" 
        className="add-button"
        disabled={isSubmitting || !input.trim()}
      >
        {isSubmitting ? 'Adding...' : 'Add Task'}
      </button>
    </form>
  );
};

export default TodoForm;
    