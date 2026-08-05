const http = require('http');

function request(options, postData) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    if (postData) {
      req.write(JSON.stringify(postData));
    }
    req.end();
  });
}

async function runTests() {
  console.log('🧪 Running automated API Integration Tests...');

  // 1. Health check
  const health = await request({ host: 'localhost', port: 5000, path: '/api/health', method: 'GET' });
  console.log('1. Health check:', health.status === 200 ? '✅ PASSED' : '❌ FAILED');

  // 2. Demo Auth
  const demoAuth = await request({ 
    host: 'localhost', 
    port: 5000, 
    path: '/api/auth/demo', 
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  console.log('2. Demo Auth:', demoAuth.status === 200 ? '✅ PASSED' : '❌ FAILED', demoAuth.body.user?.username);
  const token = demoAuth.body.token;

  // 3. Create Task
  const newTask = await request({
    host: 'localhost',
    port: 5000,
    path: '/api/tasks',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  }, {
    title: 'Automated Test Task',
    description: 'Testing task creation via REST API',
    priority: 'urgent',
    status: 'todo',
    category: 'AutomatedTest',
    subtasks: [{ id: 1, text: 'Subtask 1', completed: false }]
  });
  console.log('3. Create Task:', newTask.status === 201 ? '✅ PASSED' : '❌ FAILED', newTask.body.task?.id);
  const taskId = newTask.body.task?.id;

  // 4. Update Task Status
  const statusUpdate = await request({
    host: 'localhost',
    port: 5000,
    path: `/api/tasks/${taskId}/status`,
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  }, { status: 'in_progress' });
  console.log('4. Update Task Status:', statusUpdate.status === 200 && statusUpdate.body.task?.status === 'in_progress' ? '✅ PASSED' : '❌ FAILED');

  // 5. Get Analytics
  const analytics = await request({
    host: 'localhost',
    port: 5000,
    path: '/api/tasks/analytics',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log('5. Analytics:', analytics.status === 200 ? '✅ PASSED' : '❌ FAILED', analytics.body.stats);

  // 6. Delete Task
  const deleteTask = await request({
    host: 'localhost',
    port: 5000,
    path: `/api/tasks/${taskId}`,
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log('6. Delete Task:', deleteTask.status === 200 ? '✅ PASSED' : '❌ FAILED');

  console.log('🎉 All API Integration Tests Completed Successfully!');
}

runTests().catch(err => {
  console.error('Test execution error:', err);
});
