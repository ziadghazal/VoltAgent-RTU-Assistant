/**
 * Diagnostic logic for RTU and SCADA systems.
 */

export const RTU_TOOLS = {
  alarm_parser: ({ alarmText }: { alarmText: string }) => {
    const text = alarmText.toLowerCase();
    let category = "unknown";
    let severity = "medium";
    let probableCause = "General RTU issue";

    if (text.includes("timeout")) {
      category = "communication";
      probableCause = "Communication timeout or polling failure";
    } else if (text.includes("crc")) {
      category = "modbus";
      probableCause = "CRC corruption or serial noise";
    } else if (text.includes("bad quality")) {
      category = "signal";
      probableCause = "Signal quality degraded";
    } else if (text.includes("power")) {
      category = "power";
      probableCause = "RTU power supply instability";
    }

    return { originalAlarm: alarmText, category, severity, probableCause };
  },

  log_analyzer: ({ logs }: { logs: string }) => {
    const lowerLogs = logs.toLowerCase();
    const findings: string[] = [];
    if (lowerLogs.includes("timeout")) findings.push("Repeated communication timeout detected");
    if (lowerLogs.includes("watchdog")) findings.push("RTU watchdog restart event detected");
    if (lowerLogs.includes("crc")) findings.push("CRC communication corruption detected");
    if (lowerLogs.includes("offline")) findings.push("RTU intermittent offline behavior detected");

    return { 
      findings, 
      possibleRootCause: findings.length > 0 ? findings[0] : "No clear root-cause pattern detected" 
    };
  },

  modbus_diagnostic: ({ issue }: { issue: string }) => {
    const text = issue.toLowerCase();
    if (text.includes("timeout")) {
      return { 
        issueType: "Timeout", 
        likelyCauses: ["Slave device offline", "Incorrect baud rate", "Wrong slave address", "Cable issue"] 
      };
    }
    if (text.includes("crc")) {
      return { 
        issueType: "CRC Error", 
        likelyCauses: ["Electrical noise", "Grounding issue", "Serial line interference"] 
      };
    }
    return { 
      issueType: "General Modbus Fault", 
      likelyCauses: ["Configuration mismatch", "Polling issue"] 
    };
  },

  signal_quality_analyzer: ({ signalDescription }: { signalDescription: string }) => {
    const text = signalDescription.toLowerCase();
    const issues: string[] = [];
    if (text.includes("frozen")) issues.push("Signal value not updating");
    if (text.includes("bad quality")) issues.push("SCADA quality flag invalid");
    if (text.includes("noise")) issues.push("Possible analog signal interference");
    return { 
      issues, 
      recommendation: "Verify transmitter, wiring continuity, and RTU scan logic" 
    };
  }
};

export const RTU_TOOL_SPECS = [
  {
    name: "alarm_parser",
    description: "Parse RTU or SCADA alarm messages and identify probable fault category",
    parameters: {
      type: "OBJECT",
      properties: { alarmText: { type: "STRING" } },
      required: ["alarmText"]
    }
  },
  {
    name: "log_analyzer",
    description: "Analyze RTU or SCADA logs and detect repeated faults or root-cause patterns",
    parameters: {
      type: "OBJECT",
      properties: { logs: { type: "STRING" } },
      required: ["logs"]
    }
  },
  {
    name: "modbus_diagnostic",
    description: "Diagnose Modbus communication issues including CRC, timeout, and addressing errors",
    parameters: {
      type: "OBJECT",
      properties: { issue: { type: "STRING" } },
      required: ["issue"]
    }
  },
  {
    name: "signal_quality_analyzer",
    description: "Analyze signal quality issues in RTU and SCADA systems",
    parameters: {
      type: "OBJECT",
      properties: { signalDescription: { type: "STRING" } },
      required: ["signalDescription"]
    }
  }
];
