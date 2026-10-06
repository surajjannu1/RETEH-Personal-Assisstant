---
name: api-tester
description: Test REST endpoints using curl and verify HTTP 200 responses.
version: 1.0.0
author: RETEH Agent
tags:
  - api-testing
  - curl
  - rest-endpoints
triggers:
  - test rest endpoints
  - verify http 200
  - api test
  - check endpoint
required_tools:
  - shell.execute
platforms:
  - windows
  - linux
  - darwin
---

# api-tester Skill

## When to Use
Use this skill to test REST endpoints using curl and verify HTTP response codes.

## Prerequisites
- curl installed and available in the system PATH.
- Target REST endpoint URL and expected HTTP response code (default 200).

## Procedure
1. **Set API Endpoint**:
   - Identify the target URL to test.
2. **Execute curl Request**:
   - Run curl via `shell.execute`:
     ```bash
     curl -s -o /dev/null -w "%{http_code}" "<endpoint_url>"
     ```
3. **Verify Response Code**:
   - Check if the returned HTTP status code matches the expected response (e.g., 200).
   - If non-200, inspect response headers or body for failure diagnostics.
