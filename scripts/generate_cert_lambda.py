import json
import boto3
import uuid
from datetime import datetime, timezone
from botocore.config import Config

s3 = boto3.client('s3', config=Config(signature_version='s3v4'))
dynamodb = boto3.resource('dynamodb')
table = dynamodb.Table('cityserve-devices')

BUCKET_NAME = 'cityserve-compliance-certs'

NIST_DETAILS = {
    'Clear': {
        'label':    'Clear (NIST SP 800-88 Rev. 1, Sec. 2.3)',
        'badge':    'CLEAR',
        'color':    '#1d4ed8',
        'bg':       '#eff6ff',
        'border':   '#bfdbfe',
        'summary':  'Overwrite with a non-sensitive pattern',
        'detail':   (
            'Clear applies logical techniques to sanitize data in all user-addressable storage locations. '
            'All addressable locations are overwritten using a single character or complement, providing '
            'protection against simple non-invasive data recovery techniques. This method is appropriate '
            'for magnetic media (HDDs) that will be reused within the same organization or released '
            'outside organizational control.'
        ),
        'assurance': 'Protects against keyboard attack and basic forensic recovery.'
    },
    'Purge': {
        'label':    'Purge (NIST SP 800-88 Rev. 1, Sec. 2.4)',
        'badge':    'PURGE',
        'color':    '#6d28d9',
        'bg':       '#f5f3ff',
        'border':   '#ddd6fe',
        'summary':  'Cryptographic erasure or secure erase command',
        'detail':   (
            'Purge renders Target Data recovery infeasible using state-of-the-art laboratory techniques. '
            'For SSDs and NVMe drives, the ATA Secure Erase or NVMe Format command cryptographically '
            'erases all data by discarding the encryption key. For mobile devices, factory reset with '
            'full encryption wipe is applied per manufacturer guidance. This method meets NIST requirements '
            'for media released outside organizational control or intended for donation.'
        ),
        'assurance': 'Protects against state-of-the-art laboratory attack.'
    },
    'Destroy': {
        'label':    'Destroy (NIST SP 800-88 Rev. 1, Sec. 2.5)',
        'badge':    'DESTROY',
        'color':    '#b91c1c',
        'bg':       '#fef2f2',
        'border':   '#fecaca',
        'summary':  'Physical destruction renders media unrecoverable',
        'detail':   (
            'Destroy renders the media incapable of storing data and ensures that data is completely '
            'unrecoverable by any means, including state-of-the-art laboratory techniques. Physical '
            'destruction methods include disintegration, shredding, pulverizing, melting, or incineration. '
            'This method is applied to media that cannot be effectively sanitized by other means, '
            'is not reusable, or contains data at the highest sensitivity levels.'
        ),
        'assurance': 'No recovery possible by any known technique.'
    },
}


def lambda_handler(event, context):
    body       = json.loads(event['body'])
    device_id  = body.get('deviceId')
    created_at = body.get('createdAt')

    response = table.get_item(Key={'deviceId': device_id, 'createdAt': created_at})
    device   = response.get('Item', {})

    # Certificate metadata
    cert_id     = f"CS-{datetime.now(timezone.utc).strftime('%Y')}-{uuid.uuid4().hex[:8].upper()}"
    issued_at   = datetime.now(timezone.utc).strftime('%B %d, %Y at %H:%M UTC')
    issued_date = datetime.now(timezone.utc).strftime('%B %d, %Y')

    # Device fields
    make_model    = device.get('makeModel',       'Not recorded')
    serial_number = device.get('serialNumber',    'Not recorded')
    device_type   = device.get('deviceType',      'N/A').capitalize()
    storage_type  = device.get('storageType',     'N/A')
    nist_method   = device.get('nistMethod',      'N/A')
    worker        = device.get('assignedWorker',  'N/A')
    steps         = device.get('steps',           [])
    steps_str     = ' &rsaquo; '.join(steps) if steps else 'N/A'

    # Auto-report fields
    auto_reported  = device.get('autoReported',   False)
    wipe_tool      = device.get('wipeTool',       'Manual process')
    wipe_timestamp = device.get('wipeTimestamp',  issued_at)
    wipe_source    = f"{wipe_tool} (auto-reported)" if auto_reported else "Manual verification"

    nist         = NIST_DETAILS.get(nist_method, {
        'label':     nist_method,
        'badge':     nist_method.upper(),
        'color':     '#334155',
        'bg':        '#f8fafc',
        'border':    '#e2e8f0',
        'summary':   'N/A',
        'detail':    'No additional detail available.',
        'assurance': 'N/A',
    })

    cert_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CityServe Compliance Certificate | {cert_id}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after {{ box-sizing: border-box; margin: 0; padding: 0; }}

    body {{
      font-family: 'Inter', Arial, sans-serif;
      background: #eef0f5;
      color: #0f172a;
      -webkit-font-smoothing: antialiased;
      padding: 32px 16px 48px;
    }}

    .page {{
      max-width: 880px;
      margin: 0 auto;
      background: #fff;
      border-radius: 18px;
      overflow: hidden;
      box-shadow: 0 20px 60px rgba(0,0,0,0.14), 0 4px 16px rgba(0,0,0,0.06);
    }}

    /* Top accent bar */
    .accent-bar {{
      height: 5px;
      background: linear-gradient(90deg, #2a0f50 0%, #522398 50%, #7c3aed 100%);
    }}

    /* Header */
    .header {{
      background: linear-gradient(140deg, #1e0a3c 0%, #2a0f50 40%, #3d1870 75%, #522398 100%);
      padding: 40px 52px 38px;
      color: #fff;
      position: relative;
      overflow: hidden;
    }}

    /* Decorative circle behind header */
    .header::before {{
      content: '';
      position: absolute;
      top: -60px;
      right: -60px;
      width: 260px;
      height: 260px;
      background: rgba(255,255,255,0.04);
      border-radius: 50%;
    }}

    .header::after {{
      content: '';
      position: absolute;
      bottom: -80px;
      right: 80px;
      width: 180px;
      height: 180px;
      background: rgba(255,255,255,0.03);
      border-radius: 50%;
    }}

    .header-top {{
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 28px;
      position: relative;
    }}

    .brand {{
      display: flex;
      align-items: center;
      gap: 14px;
    }}

    .brand-mark {{
      width: 50px;
      height: 50px;
      background: rgba(255,255,255,0.12);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 19px;
      font-weight: 800;
      letter-spacing: -0.5px;
      border: 1.5px solid rgba(255,255,255,0.22);
    }}

    .brand-name {{
      font-size: 19px;
      font-weight: 700;
      letter-spacing: -0.3px;
    }}

    .brand-sub {{
      font-size: 10.5px;
      color: rgba(255,255,255,0.55);
      text-transform: uppercase;
      letter-spacing: 1.2px;
      margin-top: 3px;
    }}

    .certified-badge {{
      background: rgba(255,255,255,0.13);
      border: 1.5px solid rgba(255,255,255,0.28);
      border-radius: 28px;
      padding: 9px 22px;
      display: flex;
      align-items: center;
      gap: 9px;
      font-size: 12.5px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      position: relative;
    }}

    .certified-dot {{
      width: 9px;
      height: 9px;
      background: #4ade80;
      border-radius: 50%;
      box-shadow: 0 0 6px #4ade80;
    }}

    .header-title {{
      font-size: 30px;
      font-weight: 800;
      letter-spacing: -0.8px;
      line-height: 1.1;
      margin-bottom: 8px;
      position: relative;
    }}

    .header-subtitle {{
      font-size: 13.5px;
      color: rgba(255,255,255,0.65);
      font-weight: 400;
      position: relative;
    }}

    /* Cert meta bar */
    .cert-meta {{
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      padding: 16px 52px;
      display: flex;
      align-items: center;
      gap: 0;
    }}

    .cert-meta-item {{
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 3px;
      padding-right: 24px;
      border-right: 1px solid #e8edf3;
      margin-right: 24px;
    }}

    .cert-meta-item:last-child {{
      border-right: none;
      margin-right: 0;
      padding-right: 0;
    }}

    .cert-meta-label {{
      font-size: 9.5px;
      font-weight: 700;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.8px;
    }}

    .cert-meta-value {{
      font-size: 12.5px;
      font-weight: 600;
      color: #1e293b;
      font-family: 'SF Mono', 'Consolas', monospace;
    }}

    /* Body */
    .body {{
      padding: 40px 52px;
    }}

    .section-title {{
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1.2px;
      color: #94a3b8;
      margin-bottom: 16px;
      padding-bottom: 9px;
      border-bottom: 1px solid #f1f5f9;
    }}

    .two-col {{
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 40px;
      margin-bottom: 36px;
    }}

    .field-list {{
      display: flex;
      flex-direction: column;
      gap: 14px;
    }}

    .field-row {{
      display: flex;
      flex-direction: column;
      gap: 3px;
    }}

    .field-label {{
      font-size: 10px;
      font-weight: 700;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.6px;
    }}

    .field-value {{
      font-size: 14px;
      font-weight: 500;
      color: #1e293b;
      line-height: 1.4;
    }}

    .field-value.mono {{
      font-family: 'SF Mono', 'Consolas', monospace;
      font-size: 12.5px;
      background: #f1f5f9;
      padding: 3px 9px;
      border-radius: 6px;
      display: inline-block;
      color: #334155;
    }}

    /* NIST method callout */
    .nist-callout {{
      border: 1.5px solid {nist['border']};
      border-radius: 12px;
      overflow: hidden;
      margin-bottom: 32px;
    }}

    .nist-callout-header {{
      background: {nist['bg']};
      border-bottom: 1.5px solid {nist['border']};
      padding: 14px 20px;
      display: flex;
      align-items: center;
      gap: 12px;
    }}

    .nist-badge {{
      background: {nist['color']};
      color: #fff;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1.2px;
      padding: 4px 10px;
      border-radius: 5px;
      text-transform: uppercase;
    }}

    .nist-callout-label {{
      font-size: 13px;
      font-weight: 700;
      color: {nist['color']};
    }}

    .nist-callout-summary {{
      font-size: 12px;
      color: #64748b;
      margin-left: auto;
      font-style: italic;
    }}

    .nist-callout-body {{
      padding: 18px 20px;
      background: #fff;
    }}

    .nist-callout-body p {{
      font-size: 13px;
      color: #475569;
      line-height: 1.75;
      margin-bottom: 12px;
    }}

    .nist-assurance {{
      display: inline-flex;
      align-items: center;
      gap: 7px;
      background: {nist['bg']};
      border: 1px solid {nist['border']};
      border-radius: 6px;
      padding: 6px 12px;
      font-size: 11.5px;
      font-weight: 600;
      color: {nist['color']};
    }}

    /* Steps */
    .steps-row {{
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 32px;
    }}

    .step-chip {{
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      border-radius: 20px;
      padding: 4px 12px;
      font-size: 12px;
      font-weight: 500;
      color: #475569;
    }}

    .step-chip.completed {{
      background: #f0fdf4;
      border-color: #bbf7d0;
      color: #166534;
    }}

    /* Compliance statement */
    .statement {{
      background: #fafbfc;
      border: 1px solid #e2e8f0;
      border-left: 4px solid #522398;
      border-radius: 10px;
      padding: 22px 26px;
      margin-bottom: 36px;
    }}

    .statement p {{
      font-size: 13.5px;
      color: #334155;
      line-height: 1.75;
    }}

    /* Divider */
    .divider {{
      height: 1px;
      background: #f1f5f9;
      margin-bottom: 28px;
    }}

    /* Signature section */
    .signatures {{
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 28px;
      margin-bottom: 8px;
    }}

    .sig-block {{
      border-top: 2px solid #e2e8f0;
      padding-top: 12px;
    }}

    .sig-label {{
      font-size: 10px;
      font-weight: 700;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.6px;
    }}

    .sig-value {{
      font-size: 13.5px;
      color: #1e293b;
      font-weight: 500;
      margin-top: 5px;
      min-height: 22px;
    }}

    /* Footer */
    .footer {{
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      padding: 20px 52px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }}

    .footer-left {{
      font-size: 10.5px;
      color: #94a3b8;
      line-height: 1.7;
    }}

    .footer-right {{
      font-size: 10.5px;
      color: #94a3b8;
      text-align: right;
      line-height: 1.7;
    }}

    @media print {{
      body {{ background: #fff; padding: 0; }}
      .page {{ margin: 0; border-radius: 0; box-shadow: none; }}
    }}
  </style>
</head>
<body>
  <div class="page">

    <div class="accent-bar"></div>

    <!-- Header -->
    <div class="header">
      <div class="header-top">
        <div class="brand">
          <div class="brand-mark">CS</div>
          <div>
            <div class="brand-name">CityServe</div>
            <div class="brand-sub">GCU &middot; Device Compliance</div>
          </div>
        </div>
        <div class="certified-badge">
          <span class="certified-dot"></span>
          Certified
        </div>
      </div>
      <div class="header-title">Certificate of Data Sanitization</div>
      <div class="header-subtitle">Issued in accordance with NIST SP 800-88 Rev. 1 &mdash; Guidelines for Media Sanitization</div>
    </div>

    <!-- Cert meta bar -->
    <div class="cert-meta">
      <div class="cert-meta-item">
        <span class="cert-meta-label">Certificate ID</span>
        <span class="cert-meta-value">{cert_id}</span>
      </div>
      <div class="cert-meta-item">
        <span class="cert-meta-label">Date Issued</span>
        <span class="cert-meta-value">{issued_date}</span>
      </div>
      <div class="cert-meta-item">
        <span class="cert-meta-label">Standard</span>
        <span class="cert-meta-value">NIST SP 800-88 Rev. 1</span>
      </div>
      <div class="cert-meta-item">
        <span class="cert-meta-label">Issued By</span>
        <span class="cert-meta-value">CityServe Compliance</span>
      </div>
    </div>

    <!-- Body -->
    <div class="body">

      <!-- Device + Sanitization two-col -->
      <div class="two-col">
        <div>
          <div class="section-title">Device Information</div>
          <div class="field-list">
            <div class="field-row">
              <span class="field-label">Make and Model</span>
              <span class="field-value">{make_model}</span>
            </div>
            <div class="field-row">
              <span class="field-label">Serial Number</span>
              <span class="field-value mono">{serial_number}</span>
            </div>
            <div class="field-row">
              <span class="field-label">Device Type</span>
              <span class="field-value">{device_type}</span>
            </div>
            <div class="field-row">
              <span class="field-label">Storage Type</span>
              <span class="field-value">{storage_type}</span>
            </div>
            <div class="field-row">
              <span class="field-label">Device ID</span>
              <span class="field-value mono">{device_id}</span>
            </div>
          </div>
        </div>

        <div>
          <div class="section-title">Sanitization Record</div>
          <div class="field-list">
            <div class="field-row">
              <span class="field-label">NIST Method</span>
              <span class="field-value" style="color:{nist['color']};font-weight:700;">{nist['label']}</span>
            </div>
            <div class="field-row">
              <span class="field-label">Tool Used</span>
              <span class="field-value">{wipe_tool}</span>
            </div>
            <div class="field-row">
              <span class="field-label">Date Sanitized</span>
              <span class="field-value">{wipe_timestamp}</span>
            </div>
            <div class="field-row">
              <span class="field-label">Performed By</span>
              <span class="field-value">{worker}</span>
            </div>
            <div class="field-row">
              <span class="field-label">Verification</span>
              <span class="field-value">{wipe_source}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- NIST Method callout -->
      <div class="section-title">NIST Method Detail</div>
      <div class="nist-callout">
        <div class="nist-callout-header">
          <span class="nist-badge">{nist['badge']}</span>
          <span class="nist-callout-label">{nist['label']}</span>
          <span class="nist-callout-summary">{nist['summary']}</span>
        </div>
        <div class="nist-callout-body">
          <p>{nist['detail']}</p>
          <span class="nist-assurance">&#10003;&nbsp; {nist['assurance']}</span>
        </div>
      </div>

      <!-- Processing steps -->
      <div class="section-title">Processing Steps Completed</div>
      <div class="steps-row">
        {"".join(f'<span class="step-chip completed">{s}</span>' for s in steps) if steps else '<span class="step-chip">N/A</span>'}
      </div>

      <!-- Compliance statement -->
      <div class="statement">
        <p>
          This certificate confirms that the above device has been sanitized in full accordance with
          <strong>NIST SP 800-88 Rev. 1</strong> (Guidelines for Media Sanitization) using the
          <strong>{nist['label']}</strong> method. Sanitization was completed on
          <strong>{wipe_timestamp}</strong> by <strong>{worker}</strong> and recorded in the CityServe
          compliance system. This document serves as official evidence that all reasonable steps were taken
          to render data on this device unrecoverable prior to reuse, donation, or disposal, in accordance
          with federal guidelines for media sanitization.
        </p>
      </div>

      <div class="divider"></div>

      <!-- Signatures -->
      <div class="signatures">
        <div class="sig-block">
          <div class="sig-label">Performed By</div>
          <div class="sig-value">{worker}</div>
        </div>
        <div class="sig-block">
          <div class="sig-label">Authorized Supervisor</div>
          <div class="sig-value">&nbsp;</div>
        </div>
        <div class="sig-block">
          <div class="sig-label">Date</div>
          <div class="sig-value">{issued_date}</div>
        </div>
      </div>

    </div>

    <!-- Footer -->
    <div class="footer">
      <div class="footer-left">
        CityServe Device Compliance Portal &middot; GCU<br />
        Certificate ID: {cert_id} &middot; Generated {issued_at}
      </div>
      <div class="footer-right">
        NIST SP 800-88 Rev. 1<br />
        Guidelines for Media Sanitization
      </div>
    </div>

  </div>
</body>
</html>"""

    key = f"certs/{device_id}.html"
    s3.put_object(
        Bucket=BUCKET_NAME,
        Key=key,
        Body=cert_html,
        ContentType='text/html'
    )

    url = s3.generate_presigned_url(
        'get_object',
        Params={'Bucket': BUCKET_NAME, 'Key': key},
        ExpiresIn=86400
    )

    table.update_item(
        Key={
            'deviceId': device_id,
            'createdAt': created_at
        },
        UpdateExpression='SET certUrl = :url, certId = :cid',
        ExpressionAttributeValues={
            ':url': url,
            ':cid': cert_id
        }
    )

    return {
        'statusCode': 200,
        'headers': {
            'Access-Control-Allow-Origin': '*'
        },
        'body': json.dumps({
            'message': 'Certificate generated',
            'certUrl': url,
            'certId': cert_id
        })
    }
