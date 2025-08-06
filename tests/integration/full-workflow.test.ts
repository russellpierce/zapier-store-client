/**
 * End-to-end integration tests demonstrating complete Redis-like workflows
 * Tests complex scenarios using multiple operation types together
 */

import { createTestClient, generateTestKey, delay } from '../setup/test-env';

describe('Full Workflow Integration Tests', () => {
  const client = createTestClient();

  describe('E2E Redis-like scenarios', () => {
    it('should handle a complete shopping cart scenario', async () => {
      const userKey = generateTestKey('user');
      const cartKey = generateTestKey('cart');
      const statsKey = generateTestKey('stats');
      const sessionKey = generateTestKey('session');
      
      // Set user information
      await client.hset(userKey, 'id', 'user123');
      await client.hset(userKey, 'name', 'John Doe');
      await client.hset(userKey, 'email', 'john@example.com');
      await delay();
      
      // Initialize session counter
      await client.incr(sessionKey);
      const sessionId = await client.get(sessionKey);
      await delay();
      
      // Add items to cart (using list operations)
      await client.rpush(cartKey, 'item1', 'item2');
      await delay();
      
      await client.lpush(cartKey, 'priority-item');
      await delay();
      
      // Verify cart contents and order
      const cart = await client.get(cartKey) as any[];
      expect(cart).toEqual(['priority-item', 'item1', 'item2']);
      
      // Update cart statistics
      await client.hset(statsKey, 'item_count', cart?.length || 0);
      await client.hset(statsKey, 'session_id', sessionId);
      await client.hset(statsKey, 'last_updated', Date.now());
      await delay();
      
      // Process cart (remove items)
      const processedItem = await client.lpop(cartKey);
      expect(processedItem).toBe('priority-item');
      await delay();
      
      // Update stats after processing
      const updatedCart = await client.get(cartKey) as any[];
      await client.hset(statsKey, 'item_count', updatedCart?.length || 0);
      await client.hset(statsKey, 'processed_items', 1);
      await delay();
      
      // Verify final state
      const finalCart = await client.get(cartKey);
      expect(finalCart).toEqual(['item1', 'item2']);
      
      const userInfo = await client.hgetall(userKey);
      expect(userInfo).toEqual({
        id: 'user123',
        name: 'John Doe',
        email: 'john@example.com'
      });
      
      const stats = await client.hgetall(statsKey);
      expect(stats?.item_count).toBe(2);
      expect(stats?.processed_items).toBe(1);
      expect(stats?.session_id).toBe(1);
      
      // Clean up
      await client.del(userKey);
      await client.del(cartKey);
      await client.del(statsKey);
      await client.del(sessionKey);
    });

    it('should handle a task queue workflow', async () => {
      const taskQueueKey = generateTestKey('task_queue');
      const taskCounterKey = generateTestKey('task_counter');
      const processedTasksKey = generateTestKey('processed_tasks');
      const statsKey = generateTestKey('queue_stats');
      
      // Initialize task counter
      await client.set(taskCounterKey, 0);
      await delay();
      
      // Add tasks to queue (FIFO using RPUSH/LPOP)
      const tasks = ['send-email', 'process-payment', 'update-inventory', 'send-notification'];
      
      for (const task of tasks) {
        // Increment task counter
        const taskId = await client.incr(taskCounterKey);
        await delay();
        
        // Add task with ID to queue
        const taskWithId = `${taskId}:${task}`;
        await client.rpush(taskQueueKey, taskWithId);
        await delay();
      }
      
      // Verify queue state
      const queue = await client.get(taskQueueKey);
      expect(queue).toEqual(['1:send-email', '2:process-payment', '3:update-inventory', '4:send-notification']);
      
      // Process tasks one by one
      const processedTasks = [];
      
      while (true) {
        const task = await client.lpop(taskQueueKey);
        if (!task) break;
        
        processedTasks.push(task);
        
        // Store processed task info
        const [taskId, taskName] = (task as string).split(':');
        await client.hset(processedTasksKey, taskId, {
          name: taskName,
          processed_at: Date.now(),
          status: 'completed'
        });
        await delay();
      }
      
      // Verify all tasks were processed in correct order
      expect(processedTasks).toEqual(['1:send-email', '2:process-payment', '3:update-inventory', '4:send-notification']);
      
      // Verify queue is empty
      const emptyQueue = await client.get(taskQueueKey);
      expect(emptyQueue).toEqual([]);
      
      // Check processed tasks
      const processedTask1 = await client.hget(processedTasksKey, '1') as any;
      expect(processedTask1?.name).toBe('send-email');
      expect(processedTask1?.status).toBe('completed');
      
      // Update final stats
      await client.hset(statsKey, 'total_tasks', processedTasks.length);
      await client.hset(statsKey, 'queue_empty', true);
      await client.hset(statsKey, 'final_counter', await client.get(taskCounterKey));
      await delay();
      
      const finalStats = await client.hgetall(statsKey);
      expect(finalStats?.total_tasks).toBe(4);
      expect(finalStats?.queue_empty).toBe(true);
      expect(finalStats?.final_counter).toBe(4);
      
      // Clean up
      await client.del(taskQueueKey);
      await client.del(taskCounterKey);
      await client.del(processedTasksKey);
      await client.del(statsKey);
    });

    it('should handle a leaderboard scenario with complex data manipulation', async () => {
      const playersKey = generateTestKey('players');
      const scoresKey = generateTestKey('scores');
      const gameHistoryKey = generateTestKey('game_hist');
      const globalStatsKey = generateTestKey('gstats');
      const playerCountKey = generateTestKey('pcount');
      const eventsKey = generateTestKey('events');
      
      // Initialize global stats
      await client.hset(globalStatsKey, 'games_played', 0);
      await client.hset(globalStatsKey, 'total_players', 0);
      await delay();
      
      // Add players
      const players = [
        { id: 'player1', name: 'Alice', score: 150 },
        { id: 'player2', name: 'Bob', score: 200 },
        { id: 'player3', name: 'Charlie', score: 175 }
      ];
      
      for (const player of players) {
        // Store player info
        await client.hset(playersKey, player.id, {
          name: player.name,
          score: player.score,
          joined_at: Date.now()
        });
        await delay();
        
        // Update player count
        await client.incr(playerCountKey);
        await delay();
      }
      
      // Add game events to history (LIFO stack using LPUSH/LPOP)
      const gameEvents = [
        'Alice scored 50 points',
        'Bob scored 75 points', 
        'Charlie scored 25 points',
        'Game ended'
      ];
      
      for (const event of gameEvents) {
        await client.lpush(gameHistoryKey, `${Date.now()}:${event}`);
        await delay();
        await client.incr(eventsKey);
        await delay();
      }
      
      // Process recent events (most recent first due to LPUSH)
      const recentEvents = [];
      for (let i = 0; i < 2; i++) {
        const event = await client.lpop(gameHistoryKey);
        if (event) {
          recentEvents.push((event as string).split(':')[1]); // Extract event text
        }
        await delay();
      }
      
      // Should get most recent events first
      expect(recentEvents[0]).toBe('Game ended');
      expect(recentEvents[1]).toBe('Charlie scored 25 points');
      
      // Verify remaining history
      const remainingHistory = await client.get(gameHistoryKey);
      expect(remainingHistory).toHaveLength(2);
      
      // Update final scores and create leaderboard
      await client.hset(scoresKey, 'Alice', 200); // 150 + 50
      await client.hset(scoresKey, 'Bob', 275);   // 200 + 75  
      await client.hset(scoresKey, 'Charlie', 200); // 175 + 25
      await delay();
      
      // Get all scores
      const allScores = await client.hgetall(scoresKey);
      expect(allScores).toEqual({
        Alice: 200,
        Bob: 275,
        Charlie: 200
      });
      
      // Update global stats
      const playerCount = await client.get(playerCountKey);
      const eventCount = await client.get(eventsKey);
      
      await client.hset(globalStatsKey, 'total_players', playerCount);
      await client.hset(globalStatsKey, 'total_events', eventCount);
      await client.hset(globalStatsKey, 'highest_score', 275);
      await client.hset(globalStatsKey, 'game_completed', true);
      await delay();
      
      const finalStats = await client.hgetall(globalStatsKey);
      expect(finalStats?.total_players).toBe(3);
      expect(finalStats?.total_events).toBe(4);
      expect(finalStats?.highest_score).toBe(275);
      expect(finalStats?.game_completed).toBe(true);
      
      // Clean up
      await client.del(playersKey);
      await client.del(scoresKey);
      await client.del(gameHistoryKey);
      await client.del(globalStatsKey);
      await client.del(playerCountKey);
      await client.del(eventsKey);
    });
  });

  describe('Data consistency and persistence', () => {
    it('should maintain data consistency across complex operations', async () => {
      const stringKey = generateTestKey('str');
      const listKey = generateTestKey('list');
      const hashKey = generateTestKey('hash');
      const counterKey = generateTestKey('counter');
      
      // Create a complex data structure
      await client.set(stringKey, 'persistent-value');
      await client.rpush(listKey, 'item1', 'item2', 'item3');
      await client.hset(hashKey, 'field1', 'value1');
      await client.hset(hashKey, 'field2', 'value2');
      await client.set(counterKey, 0);
      await delay();
      
      // Perform operations that modify the data
      const originalString = await client.get(stringKey);
      const listItem = await client.lpop(listKey);
      await client.hset(hashKey, 'field3', 'value3');
      await client.hdel(hashKey, 'field1');
      const newCount = await client.incr(counterKey);
      await delay();
      
      // Verify all changes persisted correctly
      expect(originalString).toBe('persistent-value');
      expect(listItem).toBe('item1');
      expect(newCount).toBe(1);
      
      // Verify final state
      const finalString = await client.get(stringKey);
      const finalList = await client.get(listKey);
      const finalHash = await client.hgetall(hashKey);
      const finalCounter = await client.get(counterKey);
      
      expect(finalString).toBe('persistent-value');
      expect(finalList).toEqual(['item2', 'item3']);
      expect(finalHash).toEqual({
        field2: 'value2',
        field3: 'value3'
      });
      expect(finalCounter).toBe(1);
      
      // Clean up
      await client.del(stringKey);
      await client.del(listKey);
      await client.del(hashKey);
      await client.del(counterKey);
    });
  });
});