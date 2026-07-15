import { spawn, ChildProcess } from 'child_process';
import { FFufOptions, FFufResult, FFufRequest } from '../types/fuzz-result';
import axios, { AxiosResponse } from 'axios';

export class FfufScanner {
  private currentFuzz: ChildProcess | null = null;
  private currentResult: FFufResult | null = null;
  private isFuzzing: boolean = false;
  private requestCounter: number = 0;

  async fuzz(options: FFufOptions): Promise<FFufResult> {
    if (this.isFuzzing) {
      throw new Error('Fuzz already in progress');
    }

    this.isFuzzing = true;
    this.requestCounter = 0;
    const fuzzId = `ffuf_${Date.now()}`;
    
    this.currentResult = {
      id: fuzzId,
      url: options.url,
      wordlist: options.wordlist,
      startTime: new Date(),
      requests: [],
      status: 'running',
      progress: 0
    };

    try {
      await this.executeFFuf(options);
      
      if (this.currentResult) {
        this.currentResult.status = 'completed';
        this.currentResult.endTime = new Date();
        this.currentResult.duration = this.currentResult.endTime.getTime() - this.currentResult.startTime.getTime();
        this.currentResult.progress = 100;
      }
    } catch (error: any) {
      if (this.currentResult) {
        this.currentResult.status = 'error';
        this.currentResult.error = error.message;
      }
      throw error;
    } finally {
      this.isFuzzing = false;
      this.currentFuzz = null;
    }

    return this.currentResult!;
  }

  private async executeFFuf(options: FFufOptions): Promise<void> {
    return new Promise((resolve, reject) => {
      this.checkFFufAvailable().then(available => {
        if (!available) {
          this.simulateFFuf(options).then(() => resolve()).catch(reject);
          return;
        }

        const args = this.buildFFufArgs(options);
        const ffufProcess = spawn('ffuf', args, {
          shell: true,
          stdio: ['pipe', 'pipe', 'pipe']
        });

        this.currentFuzz = ffufProcess;

        ffufProcess.stdout.on('data', (data) => {
          const output = data.toString();
          this.parseFFufOutput(output);
        });

        ffufProcess.stderr.on('data', (data) => {
          const output = data.toString();
        });

        ffufProcess.on('close', (code) => {
          if (code === 0 || code === null) {
            resolve();
          } else {
            reject(new Error(`FFuf process exited with code ${code}`));
          }
        });

        ffufProcess.on('error', (error) => {
          this.simulateFFuf(options).then(() => resolve()).catch(reject);
        });
      });
    });
  }

  private buildFFufArgs(options: FFufOptions): string[] {
    const args: string[] = [];

    // URL with FUZZ placeholder
    if (!options.url.includes('FUZZ')) {
      args.push('-u', options.url + '/FUZZ');
    } else {
      args.push('-u', options.url);
    }

    // Wordlist
    if (options.wordlistFile) {
      args.push('-w', options.wordlistFile);
    } else if (options.wordlist) {
      // Create temp wordlist file
      args.push('-w', '-');
    }

    // Method
    if (options.method) {
      args.push('-X', options.method);
    }

    // Data
    if (options.data) {
      args.push('-d', options.data);
    }

    // Headers
    if (options.headers) {
      const headerParts = options.headers.split('\n');
      for (const header of headerParts) {
        if (header.trim()) {
          args.push('-H', header.trim());
        }
      }
    }

    // Cookies
    if (options.cookies) {
      args.push('-b', options.cookies);
    }

    // Proxy
    if (options.proxy) {
      args.push('-x', options.proxy);
    }

    // Threads
    if (options.threads) {
      args.push('-t', options.threads.toString());
    }

    // Delay
    if (options.delay) {
      args.push('-p', options.delay.toString());
    }

    // Timeout
    if (options.timeout) {
      args.push('-timeout', options.timeout.toString());
    }

    // Follow redirects
    if (options.followRedirects) {
      args.push('-r');
    }

    // Rate
    if (options.rate) {
      args.push('-rate', options.rate.toString());
    }

    // Recursion
    if (options.recursion) {
      args.push('-recursion');
      if (options.recursionDepth) {
        args.push('-recursion-depth', options.recursionDepth.toString());
      }
    }

    // Extension
    if (options.extension) {
      args.push('-e', options.extension);
    }

    // Match filters
    if (options.matchStatus) {
      args.push('-mc', options.matchStatus);
    }

    if (options.matchSize) {
      args.push('-ms', options.matchSize);
    }

    if (options.matchWords) {
      args.push('-mw', options.matchWords);
    }

    if (options.matchLines) {
      args.push('-ml', options.matchLines);
    }

    if (options.matchTime) {
      args.push('-mt', options.matchTime);
    }

    if (options.matchRegex) {
      args.push('-mr', options.matchRegex);
    }

    // Filter filters
    if (options.filterStatus) {
      args.push('-fc', options.filterStatus);
    }

    if (options.filterSize) {
      args.push('-fs', options.filterSize);
    }

    if (options.filterWords) {
      args.push('-fw', options.filterWords);
    }

    if (options.filterLines) {
      args.push('-fl', options.filterLines);
    }

    if (options.filterTime) {
      args.push('-ft', options.filterTime);
    }

    if (options.filterRegex) {
      args.push('-fr', options.filterRegex);
    }

    // Output
    if (options.output) {
      args.push('-o', options.output);
    }

    if (options.outputFormat) {
      args.push('-of', options.outputFormat);
    } else {
      args.push('-of', 'json');
    }

    // Other options
    if (options.ignoreWordlistComments) args.push('-ic');
    if (options.quiet) args.push('-s');
    if (options.verbose) args.push('-v');
    if (options.nonInteractive) args.push('-noninteractive');
    if (options.ssl) args.push('-k');
    if (options.color) args.push('-c');
    if (options.noColor) args.push('-c=false');

    return args;
  }

  private async checkFFufAvailable(): Promise<boolean> {
    return new Promise((resolve) => {
      const testProcess = spawn('ffuf', ['-V'], { shell: true });
      testProcess.on('close', (code) => resolve(code === 0));
      testProcess.on('error', () => resolve(false));
      setTimeout(() => resolve(false), 2000);
    });
  }

  private async simulateFFuf(options: FFufOptions): Promise<void> {
    // Simulated FFuf for Windows when not installed
    const url = options.url;
    const words = options.wordlist ? options.wordlist.split('\n').filter(w => w.trim()) : 
      ['admin', 'login', 'test', 'index', 'home', 'api', 'config', 'backup', 'assets', 'static'];
    
    const requests: FFufRequest[] = [];
    const method = options.method || 'GET';

    for (const word of words.slice(0, 100)) {
      if (!this.isFuzzing) break;

      const testUrl = url.replace('FUZZ', word);
      try {
        const startTime = Date.now();
        const response: AxiosResponse = await axios({
          method: method.toLowerCase(),
          url: testUrl,
          timeout: options.timeout ? options.timeout * 1000 : 5000,
          maxRedirects: options.followRedirects ? 5 : 0,
          validateStatus: () => true
        });
        const duration = Date.now() - startTime;

        this.requestCounter++;
        const responseText = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
        const words = responseText.split(/\s+/).length;
        const lines = responseText.split('\n').length;

        requests.push({
          url: testUrl,
          statusCode: response.status,
          size: responseText.length,
          words,
          lines,
          duration,
          word,
          timestamp: new Date()
        });

        if (this.currentResult) {
          this.currentResult.requests = requests;
          this.currentResult.completedRequests = this.requestCounter;
          this.currentResult.totalRequests = words.length;
          this.currentResult.progress = (this.requestCounter / words.length) * 100;
        }

        if (options.delay) {
          await new Promise(resolve => setTimeout(resolve, options.delay! * 1000));
        }
      } catch (error) {
        // Request failed, continue
      }
    }

    await new Promise(resolve => setTimeout(resolve, 500));
  }

  private parseFFufOutput(output: string): void {
    // FFuf JSON output format
    try {
      const lines = output.split('\n').filter(line => line.trim());
      
      for (const line of lines) {
        try {
          const result = JSON.parse(line);
          if (result.url && result.status) {
            this.requestCounter++;
            if (this.currentResult) {
              this.currentResult.requests.push({
                url: result.url,
                statusCode: result.status,
                size: result.length || 0,
                words: result.words || 0,
                lines: result.lines || 0,
                duration: result.time || 0,
                word: result.input?.FUZZ || '',
                timestamp: new Date()
              });
              this.currentResult.completedRequests = this.requestCounter;
              this.currentResult.progress = this.currentResult.totalRequests 
                ? (this.requestCounter / this.currentResult.totalRequests) * 100
                : 0;
            }
          }
        } catch {
          // Not JSON, skip
        }
      }
    } catch {
      // Parse error
    }
  }

  async stop(): Promise<void> {
    if (this.currentFuzz) {
      this.currentFuzz.kill();
      this.currentFuzz = null;
    }
    if (this.currentResult) {
      this.currentResult.status = 'stopped';
    }
    this.isFuzzing = false;
  }

  getStatus(): any {
    return {
      isFuzzing: this.isFuzzing,
      result: this.currentResult
    };
  }

  // Wrapper method for IPC consistency
  async scan(options: any): Promise<any> {
    return this.fuzz(options);
  }

}

