// Global request limiter to prevent resource exhaustion
class RequestLimiter {
    constructor() {
        this.activeRequests = new Set();
        this.maxConcurrentRequests = 2; // Reduced from 3 to 2
        this.requestQueue = [];
        this.failureCount = 0;
        this.maxFailures = 3;
        this.circuitBreakerOpen = false;
        this.lastFailureTime = 0;
        this.circuitBreakerTimeout = 30000; // 30 seconds
        this.emergencyStop = false;
    }

    async makeRequest(requestFn, requestId) {
        // Emergency stop
        if (this.emergencyStop) {
            console.log(`Emergency stop active for ${requestId}, skipping...`);
            return null;
        }

        // Check circuit breaker
        if (this.circuitBreakerOpen) {
            const timeSinceLastFailure = Date.now() - this.lastFailureTime;
            if (timeSinceLastFailure < this.circuitBreakerTimeout) {
                console.log(`Circuit breaker open for ${requestId}, skipping...`);
                return null;
            } else {
                // Reset circuit breaker
                this.circuitBreakerOpen = false;
                this.failureCount = 0;
                console.log('Circuit breaker reset');
            }
        }

        // If request is already active, skip it
        if (this.activeRequests.has(requestId)) {
            console.log(`Request ${requestId} already in progress, skipping...`);
            return null;
        }

        // If too many requests are active, queue this one
        if (this.activeRequests.size >= this.maxConcurrentRequests) {
            console.log(`Too many active requests, queuing ${requestId}...`);
            return new Promise((resolve) => {
                this.requestQueue.push({ requestFn, requestId, resolve });
            });
        }

        // Add to active requests
        this.activeRequests.add(requestId);

        try {
            const result = await requestFn();
            // Reset failure count on success
            this.failureCount = 0;
            return result;
        } catch (error) {
            // Track failures
            this.failureCount++;
            this.lastFailureTime = Date.now();
            
            // Open circuit breaker if too many failures
            if (this.failureCount >= this.maxFailures) {
                this.circuitBreakerOpen = true;
                console.log('Circuit breaker opened due to too many failures');
            }
            
            throw error;
        } finally {
            // Remove from active requests
            this.activeRequests.delete(requestId);
            
            // Process next queued request
            if (this.requestQueue.length > 0) {
                const { requestFn: queuedFn, requestId: queuedId, resolve } = this.requestQueue.shift();
                resolve(this.makeRequest(queuedFn, queuedId));
            }
        }
    }

    // Emergency stop/start methods
    stopAllRequests() {
        this.emergencyStop = true;
        console.log('Emergency stop activated - all requests blocked');
    }

    resumeRequests() {
        this.emergencyStop = false;
        this.circuitBreakerOpen = false;
        this.failureCount = 0;
        console.log('Requests resumed - emergency stop deactivated');
    }

    // Get current status
    getStatus() {
        return {
            activeRequests: this.activeRequests.size,
            queuedRequests: this.requestQueue.length,
            maxConcurrent: this.maxConcurrentRequests,
            failureCount: this.failureCount,
            circuitBreakerOpen: this.circuitBreakerOpen,
            emergencyStop: this.emergencyStop
        };
    }
}

// Create global instance
const requestLimiter = new RequestLimiter();

export default requestLimiter;
