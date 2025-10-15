# Minecraft Automation Bot

## Overview
This project is an intelligent, autonomous Minecraft automation bot designed for Minecraft Java Edition servers (1.20.1). Built with Node.js, it offers AI-driven autonomous gameplay, focusing on advanced pathfinding, context-aware decision-making, real-time hazard avoidance, adaptive movement, and intelligent recovery systems. The bot is engineered for continuous 24/7 operation, featuring enterprise-grade logging and robust error handling. Its core purpose is to provide a reliable and intelligent automated player experience, capable of operating independently within a Minecraft environment.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Core Components
The bot employs a **Modular Architecture Pattern** with four main modules: Connection, Navigation, Behavior, and Logger, orchestrated by a main controller (`index.js`).

- **Main Controller (`index.js`)**: Coordinates all modules, manages configuration, and initializes the component chain (Logger → ConnectionManager → Navigator → BehaviorManager).
- **Connection Management (`src/connection.js`)**: Handles unreliable server connections, including pre-connection availability checks, exponential backoff retries, and a keepalive system to prevent timeouts. It uses `mineflayer` for Minecraft protocol implementation.
- **Navigation System (`src/navigator.js`)**: Utilizes `mineflayer-pathfinder` for intelligent 3D pathfinding with real-time hazard avoidance.
    - **Key Design Decisions**: Custom block cost functions for hazards (e.g., Lava: 100, Water: 50, Fire: 100, Holes: 10-20), proximity hazard detection, and safe movement constraints (`canDig: false`, `allowParkour: false`, `maxDropDown: 4`).
    - **Event-Driven Monitoring**: Listens to pathfinder events and includes a 60-second navigation timeout.
    - **Search Algorithms**: Employs spiral search for village/bed discovery and caches locations.
- **Behavior Management (`src/behavior.js`)**: Implements AI-driven state machine for context-aware autonomous decision-making.
    - **Intelligent Features**: Hazard level assessment (high, moderate, low risk) based on path analysis, adaptive speed control, real-time environmental scanning, movement progress monitoring, and intelligent stuck detection with a smart recovery system (jump-back, random rotation).
    - **Core Behaviors**: Health/hunger monitoring, automatic flee response, sleep cycle management, patrol system, and respawn handling.
    - **Performance Optimizations**: Event-driven architecture replaces periodic checks for efficiency.
- **Logging System (`src/logger.js`)**: Provides persistent, production-grade logging using Winston, featuring daily rotation, size-based archiving, separate error logs, automatic cleanup, and dual output (console and files).

### Configuration System
A JSON-based external configuration (`config.json`) allows runtime adjustment of server details, retry behavior, search parameters, survival thresholds, patrol settings, and logging verbosity.

### Intelligent Pathfinding Algorithm
Hazard avoidance works by pre-calculating traversal costs for blocks, using an A* algorithm to find the lowest-cost path. Real-time monitoring and dynamic adjustments ensure safety. Movement speed adapts based on path risk: high risk (walk), moderate risk (careful sprint), low risk (full sprint).

### Safety and Survival
**Anti-Griefing Measures**: Pathfinder is configured to prevent block breaking, scaffolding, or risky jumps.
**Survival Logic**: Continuous health/hunger monitoring, automatic fleeing from threats, mob avoidance, and safe respawn handling.

### State Management
The bot tracks its current activity state, bed and village locations, patrol progress, health/hunger, and hazard levels. State transitions are priority-based (e.g., Survival > Sleep > Patrol) and event-driven.

## External Dependencies

### Core Libraries
-   **mineflayer (v4.25.0)**: Primary Minecraft client library for protocol communication.
-   **mineflayer-pathfinder (v2.4.5)**: A* pathfinding plugin for `mineflayer`, including movement configuration and goal-based navigation.
-   **mineflayer-collectblock (v1.6.0)**: Plugin for item collection.

### Supporting Libraries
-   **winston (v3.x)**: Node.js logging framework.
-   **winston-daily-rotate-file (v5.x)**: Winston transport for daily log rotation and archiving.
-   **@azure/msal-node (v2.16.3)**: Microsoft Authentication Library (transitive dependency for Xbox Live auth).

### Server Requirements
-   **Minecraft Java Edition Server**: Version 1.20.1 (configurable).
-   **Node.js Runtime**: Version 18+.