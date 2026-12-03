---
sidebar_position: 9
title: "Windows Architecture Overview"
sidebar_label: "Windows Architecture"
description: "Windows architecture overview as a diagram: user mode, kernel mode, executive, kernel, drivers and HAL."
---

# Windows Architecture

import ThemedImage from '@theme/ThemedImage';
import useBaseUrl from '@docusaurus/useBaseUrl';

<ThemedImage
  alt="Operating System Model in more detail image"
  sources={{
    light: useBaseUrl('/img/cheatsheets/windows/detailed/light.svg'),
    dark: useBaseUrl('/img/cheatsheets/windows/detailed/dark.svg'),
  }}
/>

## Executives

### Configuration Manager

The Configuration Manager is responsible for implementing and managing the system registry.

### Process Manager

The Process Manager creates and terminates processes and threads, with underlying support provided by the Windows kernel. The Executive adds additional semantics and functions to these underlying lower-level objects.

### Security Reference Monitor (SRM)

is responsible for enforcing security policies on the local machine. It safeguards operating system resources, performing real-time object protection and auditing.

### I/O manager

Implements device-independent I/O and is responsible for dispatching to the appropriate device drivers for further processing.

### Plug and Play (PnP) manager

soon...
