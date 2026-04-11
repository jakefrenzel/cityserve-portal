import json
import boto3
import uuid
from datetime import datetime, timezone
from botocore.config import Config

s3 = boto3.client('s3', config=Config(signature_version='s3v4'))
dynamodb = boto3.resource('dynamodb')
table = dynamodb.Table('cityserve-devices')

BUCKET_NAME = 'cityserve-compliance-certs'

def lambda_handler(event, context):
    body = json.loads(event['body'])
    device_id = body.get('deviceId')
    created_at = body.get('createdAt')

    response = table.get_item(Key={
        'deviceId': device_id,
        'createdAt': created_at
    })
    device = response.get('Item', {})

    # Certificate metadata
    cert_id     = f"CS-{datetime.now(timezone.utc).strftime('%Y')}-{uuid.uuid4().hex[:8].upper()}"
    issued_at   = datetime.now(timezone.utc).strftime('%B %d, %Y at %H:%M UTC')
    issued_date = datetime.now(timezone.utc).strftime('%B %d, %Y')

    # Device fields
    make_model    = device.get('makeModel', 'Not recorded')
    serial_number = device.get('serialNumber', 'Not recorded')
    device_type   = device.get('deviceType', 'N/A').capitalize()
    storage_type  = device.get('storageType', 'N/A')
    nist_method   = device.get('nistMethod', 'N/A')
    worker        = device.get('assignedWorker', 'N/A')
    status        = device.get('status', 'N/A').capitalize()
    steps         = device.get('steps', [])
    steps_str     = ' › '.join(steps) if steps else 'N/A'

    # Auto-report fields
    auto_reported  = device.get('autoReported', False)
    wipe_tool      = device.get('wipeTool', 'Manual process')
    wipe_timestamp = device.get('wipeTimestamp', issued_at)
    wipe_source    = f"{wipe_tool} (auto-reported)" if auto_reported else "Manual verification"

    nist_method_descriptions = {
        'Clear':   'Clear — Overwrite (NIST SP 800-88 §2.3)',
        'Purge':   'Purge — Cryptographic Erase (NIST SP 800-88 §2.4)',
        'Destroy': 'Destroy — Physical Destruction (NIST SP 800-88 §2.5)',
    }
    nist_description = nist_method_descriptions.get(nist_method, nist_method)

    cert_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CityServe Compliance Certificate — {cert_id}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after {{ box-sizing: border-box; margin: 0; padding: 0; }}

    body {{
      font-family: 'Inter', Arial, sans-serif;
      background: #f1f5f9;
      color: #0f172a;
      -webkit-font-smoothing: antialiased;
    }}

    .page {{
      max-width: 860px;
      margin: 40px auto;
      background: #fff;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 10px 40px rgba(0,0,0,0.12);
    }}

    /* Header */
    .header {{
      background: linear-gradient(135deg, #2a0f50 0%, #3d1870 50%, #522398 100%);
      padding: 40px 48px 36px;
      color: #fff;
      position: relative;
    }}

    .header-top {{
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 24px;
    }}

    .brand {{
      display: flex;
      align-items: center;
      gap: 12px;
    }}

    .brand-mark {{
      width: 48px;
      height: 48px;
      background: rgba(255,255,255,0.15);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      font-weight: 800;
      letter-spacing: -0.5px;
      border: 1px solid rgba(255,255,255,0.2);
    }}

    .brand-name {{
      font-size: 18px;
      font-weight: 700;
      letter-spacing: -0.3px;
    }}

    .brand-sub {{
      font-size: 11px;
      color: rgba(255,255,255,0.6);
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-top: 2px;
    }}

    .certified-badge {{
      background: rgba(255,255,255,0.15);
      border: 1.5px solid rgba(255,255,255,0.3);
      border-radius: 24px;
      padding: 8px 20px;
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.5px;
    }}

    .certified-dot {{
      width: 8px;
      height: 8px;
      background: #4ade80;
      border-radius: 50%;
    }}

    .header-title {{
      font-size: 28px;
      font-weight: 800;
      letter-spacing: -0.8px;
      line-height: 1.1;
      margin-bottom: 6px;
    }}

    .header-subtitle {{
      font-size: 14px;
      color: rgba(255,255,255,0.7);
      font-weight: 400;
    }}

    /* Cert meta bar */
    .cert-meta {{
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      padding: 14px 48px;
      display: flex;
      align-items: center;
      gap: 32px;
      font-size: 12.5px;
    }}

    .cert-meta-item {{
      display: flex;
      flex-direction: column;
      gap: 2px;
    }}

    .cert-meta-label {{
      font-size: 10px;
      font-weight: 600;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.6px;
    }}

    .cert-meta-value {{
      font-size: 13px;
      font-weight: 600;
      color: #1e293b;
      font-family: 'SF Mono', 'Consolas', monospace;
    }}

    /* Body */
    .body {{
      padding: 36px 48px;
    }}

    .section-title {{
      font-size: 10.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #94a3b8;
      margin-bottom: 14px;
      padding-bottom: 8px;
      border-bottom: 1px solid #f1f5f9;
    }}

    .two-col {{
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 32px;
      margin-bottom: 32px;
    }}

    .field-list {{
      display: flex;
      flex-direction: column;
      gap: 10px;
    }}

    .field-row {{
      display: flex;
      flex-direction: column;
      gap: 2px;
    }}

    .field-label {{
      font-size: 10.5px;
      font-weight: 600;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }}

    .field-value {{
      font-size: 14px;
      font-weight: 500;
      color: #1e293b;
    }}

    .field-value.mono {{
      font-family: 'SF Mono', 'Consolas', monospace;
      font-size: 13px;
      background: #f1f5f9;
      padding: 3px 8px;
      border-radius: 5px;
      display: inline-block;
    }}

    .field-value.highlight {{
      color: #522398;
      font-weight: 700;
    }}

    /* Compliance statement */
    .statement {{
      background: #fafafa;
      border: 1px solid #e2e8f0;
      border-left: 4px solid #522398;
      border-radius: 8px;
      padding: 20px 24px;
      margin-bottom: 32px;
    }}

    .statement p {{
      font-size: 13.5px;
      color: #334155;
      line-height: 1.7;
    }}

    /* Signature section */
    .signatures {{
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 24px;
      margin-bottom: 32px;
    }}

    .sig-block {{
      border-top: 2px solid #e2e8f0;
      padding-top: 10px;
    }}

    .sig-label {{
      font-size: 10.5px;
      font-weight: 600;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }}

    .sig-value {{
      font-size: 13px;
      color: #1e293b;
      font-weight: 500;
      margin-top: 4px;
    }}

    /* Footer */
    .footer {{
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      padding: 20px 48px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }}

    .footer-left {{
      font-size: 11px;
      color: #94a3b8;
      line-height: 1.6;
    }}

    .footer-right {{
      font-size: 11px;
      color: #94a3b8;
      text-align: right;
      line-height: 1.6;
    }}

    @media print {{
      body {{ background: #fff; }}
      .page {{ margin: 0; border-radius: 0; box-shadow: none; }}
    }}
  </style>
</head>
<body>
  <div class="page">

    <!-- Header -->
    <div class="header">
      <div class="header-top">
        <div class="brand">
          <div class="brand-mark">CS</div>
          <div>
            <div class="brand-name">CityServe</div>
            <div class="brand-sub">GCU · Device Compliance</div>
          </div>
        </div>
        <div class="certified-badge">
          <span class="certified-dot"></span>
          CERTIFIED
        </div>
      </div>
      <div class="header-title">Certificate of Data Sanitization</div>
      <div class="header-subtitle">Issued in accordance with NIST SP 800-88 Rev. 1 — Guidelines for Media Sanitization</div>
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
        <span class="cert-meta-value">CityServe Automated Compliance</span>
      </div>
    </div>

    <!-- Body -->
    <div class="body">

      <div class="two-col">
        <!-- Device Information -->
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

        <!-- Sanitization Details -->
        <div>
          <div class="section-title">Sanitization Details</div>
          <div class="field-list">
            <div class="field-row">
              <span class="field-label">NIST Method Applied</span>
              <span class="field-value highlight">{nist_description}</span>
            </div>
            <div class="field-row">
              <span class="field-label">Sanitization Tool</span>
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
              <span class="field-label">Verification Source</span>
              <span class="field-value">{wipe_source}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Steps completed -->
      <div style="margin-bottom: 28px;">
        <div class="section-title">Processing Steps Completed</div>
        <div class="field-value" style="color: #475569; font-size: 13px;">{steps_str}</div>
      </div>

      <!-- Compliance statement -->
      <div class="statement">
        <p>
          This certificate confirms that the device identified above has been sanitized in full accordance
          with <strong>NIST SP 800-88 Rev. 1</strong> — Guidelines for Media Sanitization, using the
          <strong>{nist_description}</strong> method. The sanitization process was completed on
          <strong>{wipe_timestamp}</strong> and has been recorded in the CityServe compliance system.
          This record serves as official documentation that all reasonable steps were taken to render
          the data on this device unrecoverable prior to reuse, donation, or disposal.
        </p>
      </div>

      <!-- Signatures -->
      <div class="signatures">
        <div class="sig-block">
          <div class="sig-label">Performed By</div>
          <div class="sig-value">{worker}</div>
        </div>
        <div class="sig-block">
          <div class="sig-label">Authorized Supervisor</div>
          <div class="sig-value">_______________________</div>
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
        CityServe Device Compliance Portal · GCU<br />
        Certificate ID: {cert_id} · Generated {issued_at}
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
