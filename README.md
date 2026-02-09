# Monitor Ping Automation
This project automates the monitoring process of website uptime. It is designed to run in the background using PM2, ensuring the service stays online and handles tasks automatically.

## Prerequisites
Before running the project, make sure you have the following installed on your machine/server:

* **Node.js** (Latest LTS version recommended)
* **Yarn** (Package Manager)
* **PM2** (Process Manager)

If you don't have Yarn or PM2 installed, you can install them globally:

```bash
npm install -g yarn
npm install -g pm2
```

## Installation
Clone this repository or download the files to your server.

Open the terminal in the project folder.

Docker: edit Dockerfile ENV TZ to your specific region and run ```docker compose``` up to start.

Install the project dependencies using Yarn:

```bash
yarn install
```

## How to Run
To start the application in the background using PM2, run the following command. This will create a process named monitorping.

```bash
yarn start
```
<sub>Once started, the system will run in the background.</sub>

## Management & Commands
Here are the main commands to manage the application:

1. Restarting the Service 

If you need to reset the process or apply new changes, use the restart command:

```bash
pm2 restart monitorping
```

2. Viewing Logs 

To check the console output (logs) to see if the script is working correctly or to debug errors:

```bash
pm2 logs monitorping
```
<sub>Press Ctrl + C to exit the log view.</sub>

3. Monitoring Status

To see the status of the process (Online, Stopped, Uptime, Memory usage):

```bash
pm2 status
```

4. Stopping the Service

If you need to stop the automation completely:

```bash
pm2 stop monitorping
```
