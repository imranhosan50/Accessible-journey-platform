import { useState } from 'react';
import { BatteryCharging, Bluetooth, Cpu, Radio, ShieldAlert } from 'lucide-react';
import { Alert, Badge, Card, SectionHeader, StatePanel } from '../components/ui';

export function SmartWheelchairPage() {
  const [checked, setChecked] = useState(false);
  const supported = typeof navigator !== 'undefined' && 'bluetooth' in navigator;

  return (
    <div className="stack">
      <div className="page-head">
        <Badge tone="teal">Smart wheelchair integration</Badge>
        <h1>Device-ready architecture</h1>
        <p>This page prepares for compatible smart-wheelchair devices. No device is connected, no movement control is offered, and no battery or sensor value is displayed unless a real device reports it.</p>
      </div>

      <Alert tone="danger" title="Safety boundary">
        ClearPath will not implement remote movement, speed or braking controls. Any future hardware integration will be read-only unless a certified device protocol and formal safety review exist.
      </Alert>

      <div className="grid grid-2">
        <Card>
          <SectionHeader eyebrow="Device status" title="No device connected" description="Connection is intentionally not attempted until a supported device is documented." />
          <StatePanel kind="info" title="Bluetooth integration is planned" description="A compatible device, its protocol documentation and device-specific permission handling are required before any data can be trusted." />
          <button className="btn btn-outline" style={{ marginTop: 16 }} onClick={() => setChecked(true)}><Bluetooth size={17} /> Check Bluetooth availability</button>
          {checked && (
            <Alert tone={supported ? 'success' : 'warning'} title={supported ? 'Web Bluetooth is available in this browser' : 'Web Bluetooth is not available here'}>
              {supported
                ? 'Availability does not mean your wheelchair is supported. Device documentation is still required.'
                : 'Try a compatible browser and device. Native Android and iOS modules are planned for platform-specific access.'}
            </Alert>
          )}
        </Card>

        <Card>
          <SectionHeader eyebrow="Planned data" title="Supported information only" />
          <div className="list">
            <div className="list-item"><div><strong><BatteryCharging size={15} /> Battery status</strong><p>Shown only if the device exposes a documented battery characteristic.</p></div><Badge tone="neutral">Planned</Badge></div>
            <div className="list-item"><div><strong><Radio size={15} /> Sensor notifications</strong><p>Obstacle alerts require documented sensor support and testing.</p></div><Badge tone="neutral">Planned</Badge></div>
            <div className="list-item"><div><strong><Cpu size={15} /> Device dashboard</strong><p>Read-only status and diagnostics from supported hardware.</p></div><Badge tone="neutral">Planned</Badge></div>
            <div className="list-item"><div><strong><ShieldAlert size={15} /> Movement controls</strong><p>Deliberately excluded for user safety.</p></div><Badge tone="red">Not implemented</Badge></div>
          </div>
        </Card>
      </div>

      <Card>
        <SectionHeader eyebrow="Architecture" title="Activation requirements" />
        <div className="grid grid-3">
          <div className="list-item"><div><strong>Device documentation</strong><p>Exact model, protocol, permissions and supported characteristics.</p></div></div>
          <div className="list-item"><div><strong>Adapter module</strong><p>Web Bluetooth for supported browsers; native modules for React Native apps.</p></div></div>
          <div className="list-item"><div><strong>Safety testing</strong><p>Real hardware testing, failure states and accessibility review before release.</p></div></div>
        </div>
      </Card>
    </div>
  );
}
