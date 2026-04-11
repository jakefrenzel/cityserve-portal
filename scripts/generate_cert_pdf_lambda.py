import io
import json
import uuid
import boto3
from datetime import datetime, timezone
from botocore.config import Config

from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.lib.colors import HexColor, white, black
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
)
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_RIGHT

s3 = boto3.client('s3', config=Config(signature_version='s3v4'))
dynamodb = boto3.resource('dynamodb')
table = dynamodb.Table('cityserve-devices')

BUCKET_NAME = 'cityserve-compliance-certs'

# ── Brand colors ──────────────────────────────────────────────────
PURPLE_DEEP   = HexColor('#2a0f50')
PURPLE_MID    = HexColor('#3d1870')
PURPLE_MAIN   = HexColor('#522398')
PURPLE_LIGHT  = HexColor('#ede9fe')
SLATE_900     = HexColor('#0f172a')
SLATE_700     = HexColor('#334155')
SLATE_500     = HexColor('#64748b')
SLATE_400     = HexColor('#94a3b8')
SLATE_200     = HexColor('#e2e8f0')
SLATE_100     = HexColor('#f1f5f9')
SLATE_50      = HexColor('#f8fafc')
GREEN_500     = HexColor('#22c55e')


def build_pdf(cert_data: dict) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=letter,
        leftMargin=0.65 * inch,
        rightMargin=0.65 * inch,
        topMargin=0.5 * inch,
        bottomMargin=0.5 * inch,
    )

    W = letter[0] - 1.3 * inch  # usable width

    # ── Styles ────────────────────────────────────────────────────
    def style(name, **kw):
        base = ParagraphStyle(name)
        for k, v in kw.items():
            setattr(base, k, v)
        return base

    label_style = style('label',
        fontSize=7.5, leading=10, textColor=SLATE_400,
        fontName='Helvetica-Bold', spaceAfter=1)

    value_style = style('value',
        fontSize=11, leading=14, textColor=SLATE_900,
        fontName='Helvetica', spaceAfter=0)

    value_mono = style('mono',
        fontSize=10, leading=13, textColor=SLATE_900,
        fontName='Courier', spaceAfter=0)

    value_highlight = style('highlight',
        fontSize=11, leading=14, textColor=PURPLE_MAIN,
        fontName='Helvetica-Bold', spaceAfter=0)

    section_title_style = style('section_title',
        fontSize=7.5, leading=10, textColor=SLATE_400,
        fontName='Helvetica-Bold', spaceBefore=0, spaceAfter=6)

    statement_style = style('statement',
        fontSize=9.5, leading=15, textColor=SLATE_700,
        fontName='Helvetica', spaceAfter=0)

    sig_label_style = style('sig_label',
        fontSize=7.5, leading=10, textColor=SLATE_400,
        fontName='Helvetica-Bold', spaceAfter=2)

    sig_value_style = style('sig_value',
        fontSize=10, leading=13, textColor=SLATE_900,
        fontName='Helvetica')

    footer_style = style('footer',
        fontSize=7.5, leading=11, textColor=SLATE_400,
        fontName='Helvetica')

    story = []

    # ── HEADER BLOCK ─────────────────────────────────────────────
    # Brand row: "CS" mark + name/sub on left, CERTIFIED badge on right
    brand_left = Table(
        [[
            Paragraph('<font color="#ffffff" size="13"><b>CS</b></font>', style('bm', fontName='Helvetica-Bold', fontSize=13, textColor=white, alignment=TA_CENTER)),
        ]],
        colWidths=[0.48 * inch],
        rowHeights=[0.48 * inch],
        style=TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), HexColor('#ffffff33')),
            ('ROUNDEDCORNERS', [6]),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('ALIGN', (0, 0), (-1, -1), 'CENTRE'),
        ])
    )

    brand_text = Table(
        [[Paragraph('<font color="#ffffff"><b>CityServe</b></font>', style('bn', fontName='Helvetica-Bold', fontSize=13, textColor=white))],
         [Paragraph('<font color="#ffffffaa" size="8">GCU · Device Compliance</font>', style('bs', fontName='Helvetica', fontSize=8, textColor=HexColor('#ffffffaa')))]],
        colWidths=[2 * inch],
        style=TableStyle([('TOPPADDING', (0, 0), (-1, -1), 0), ('BOTTOMPADDING', (0, 0), (-1, -1), 0)])
    )

    certified_badge = Table(
        [[Paragraph('<font color="#ffffff" size="9"><b>● CERTIFIED</b></font>', style('cb', fontName='Helvetica-Bold', fontSize=9, textColor=white, alignment=TA_RIGHT))]],
        colWidths=[1.4 * inch],
        rowHeights=[0.3 * inch],
        style=TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), HexColor('#ffffff26')),
            ('ROUNDEDCORNERS', [12]),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('ALIGN', (0, 0), (-1, -1), 'CENTRE'),
            ('BOX', (0, 0), (-1, -1), 0.5, HexColor('#ffffff4d')),
        ])
    )

    header_top = Table(
        [[brand_left, brand_text, certified_badge]],
        colWidths=[0.6 * inch, W - 2.1 * inch, 1.5 * inch],
        style=TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 0),
            ('RIGHTPADDING', (0, 0), (-1, -1), 0),
            ('TOPPADDING', (0, 0), (-1, -1), 0),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
        ])
    )

    header_title = Paragraph(
        '<font color="#ffffff" size="22"><b>Certificate of Data Sanitization</b></font>',
        style('ht', fontName='Helvetica-Bold', fontSize=22, textColor=white, spaceBefore=14, spaceAfter=4)
    )
    header_sub = Paragraph(
        '<font color="#ffffffb3" size="9">Issued in accordance with NIST SP 800-88 Rev. 1 — Guidelines for Media Sanitization</font>',
        style('hs', fontName='Helvetica', fontSize=9, textColor=HexColor('#ffffffb3'))
    )

    header_inner = Table(
        [[header_top], [header_title], [header_sub]],
        colWidths=[W],
        style=TableStyle([
            ('LEFTPADDING', (0, 0), (-1, -1), 0),
            ('RIGHTPADDING', (0, 0), (-1, -1), 0),
            ('TOPPADDING', (0, 0), (-1, -1), 0),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
        ])
    )

    header_table = Table(
        [[header_inner]],
        colWidths=[W],
        style=TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), PURPLE_DEEP),
            ('ROUNDEDCORNERS', [10]),
            ('TOPPADDING', (0, 0), (-1, -1), 22),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 22),
            ('LEFTPADDING', (0, 0), (-1, -1), 24),
            ('RIGHTPADDING', (0, 0), (-1, -1), 24),
        ])
    )

    story.append(header_table)
    story.append(Spacer(1, 0.15 * inch))

    # ── CERT META BAR ─────────────────────────────────────────────
    def meta_cell(label_text, value_text, mono=False):
        vs = value_mono if mono else style('mv', fontName='Helvetica-Bold', fontSize=9.5, textColor=SLATE_900)
        return [
            Paragraph(label_text.upper(), style('ml', fontName='Helvetica-Bold', fontSize=7, textColor=SLATE_400)),
            Paragraph(value_text, vs),
        ]

    meta_data = [
        meta_cell('Certificate ID', cert_data['cert_id'], mono=True),
        meta_cell('Date Issued',    cert_data['issued_date']),
        meta_cell('Standard',       'NIST SP 800-88 Rev. 1'),
        meta_cell('Issued By',      'CityServe Automated Compliance'),
    ]

    meta_cols = []
    for cell in meta_data:
        meta_cols.append(Table([[cell[0]], [cell[1]]], colWidths=[(W - 0.09 * inch) / 4],
            style=TableStyle([
                ('TOPPADDING', (0, 0), (-1, -1), 0),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
                ('LEFTPADDING', (0, 0), (-1, -1), 0),
                ('RIGHTPADDING', (0, 0), (-1, -1), 6),
            ])
        ))

    meta_bar = Table([meta_cols], colWidths=[(W) / 4] * 4,
        style=TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), SLATE_50),
            ('BOX', (0, 0), (-1, -1), 0.5, SLATE_200),
            ('ROUNDEDCORNERS', [8]),
            ('TOPPADDING', (0, 0), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
            ('LEFTPADDING', (0, 0), (-1, -1), 14),
            ('RIGHTPADDING', (0, 0), (-1, -1), 14),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ])
    )

    story.append(meta_bar)
    story.append(Spacer(1, 0.2 * inch))

    # ── DEVICE INFO + SANITIZATION DETAILS (two columns) ─────────
    def field_block(label_text, value_text, highlight=False, mono=False):
        vs = value_highlight if highlight else (value_mono if mono else value_style)
        return Table(
            [[Paragraph(label_text.upper(), label_style)],
             [Paragraph(value_text, vs)]],
            colWidths=[(W / 2) - 0.2 * inch],
            style=TableStyle([
                ('TOPPADDING', (0, 0), (-1, -1), 0),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
                ('LEFTPADDING', (0, 0), (-1, -1), 0),
                ('RIGHTPADDING', (0, 0), (-1, -1), 0),
            ])
        )

    d = cert_data
    col_w = (W - 0.3 * inch) / 2

    device_fields = [
        field_block('Make and Model',  d['make_model']),
        field_block('Serial Number',   d['serial_number'], mono=True),
        field_block('Device Type',     d['device_type']),
        field_block('Storage Type',    d['storage_type']),
        field_block('Device ID',       d['device_id'], mono=True),
    ]

    sanit_fields = [
        field_block('NIST Method Applied', d['nist_description'], highlight=True),
        field_block('Sanitization Tool',   d['wipe_tool']),
        field_block('Date Sanitized',      d['wipe_timestamp']),
        field_block('Performed By',        d['worker']),
        field_block('Verification Source', d['wipe_source']),
    ]

    def section_block(title, fields):
        rows = [[Paragraph(title.upper(), section_title_style)]]
        rows += [[f] for f in fields]
        t = Table(rows, colWidths=[col_w],
            style=TableStyle([
                ('TOPPADDING', (0, 0), (-1, -1), 0),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
                ('LEFTPADDING', (0, 0), (-1, -1), 0),
                ('RIGHTPADDING', (0, 0), (-1, -1), 0),
                ('LINEBELOW', (0, 0), (0, 0), 0.5, SLATE_100),
            ])
        )
        return t

    two_col = Table(
        [[section_block('Device Information', device_fields),
          section_block('Sanitization Details', sanit_fields)]],
        colWidths=[col_w, col_w],
        style=TableStyle([
            ('TOPPADDING', (0, 0), (-1, -1), 0),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
            ('LEFTPADDING', (0, 0), (-1, -1), 0),
            ('RIGHTPADDING', (0, 0), (-1, -1), 0),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('LINEAFTER', (0, 0), (0, -1), 0.5, SLATE_200),
            ('RIGHTPADDING', (0, 0), (0, -1), 20),
            ('LEFTPADDING', (1, 0), (1, -1), 20),
        ])
    )

    story.append(two_col)
    story.append(Spacer(1, 0.2 * inch))

    # ── PROCESSING STEPS ─────────────────────────────────────────
    story.append(Paragraph('PROCESSING STEPS COMPLETED', section_title_style))
    story.append(Paragraph(d['steps_str'], style('steps',
        fontName='Helvetica', fontSize=9.5, textColor=SLATE_700, leading=14, spaceAfter=0)))
    story.append(Spacer(1, 0.18 * inch))

    # ── COMPLIANCE STATEMENT ──────────────────────────────────────
    statement_text = (
        f"This certificate confirms that the device identified above has been sanitized in full accordance "
        f"with <b>NIST SP 800-88 Rev. 1</b> — Guidelines for Media Sanitization, using the "
        f"<b>{d['nist_description']}</b> method. The sanitization process was completed on "
        f"<b>{d['wipe_timestamp']}</b> and has been recorded in the CityServe compliance system. "
        f"This record serves as official documentation that all reasonable steps were taken to render "
        f"the data on this device unrecoverable prior to reuse, donation, or disposal."
    )

    statement_inner = Table(
        [[Paragraph(statement_text, statement_style)]],
        colWidths=[W - 0.5 * inch],
        style=TableStyle([
            ('TOPPADDING', (0, 0), (-1, -1), 12),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
            ('LEFTPADDING', (0, 0), (-1, -1), 14),
            ('RIGHTPADDING', (0, 0), (-1, -1), 14),
        ])
    )

    statement_box = Table(
        [[statement_inner]],
        colWidths=[W],
        style=TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), SLATE_50),
            ('BOX', (0, 0), (-1, -1), 0.5, SLATE_200),
            ('LINEBEFORE', (0, 0), (0, -1), 3, PURPLE_MAIN),
            ('ROUNDEDCORNERS', [6]),
            ('TOPPADDING', (0, 0), (-1, -1), 0),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
            ('LEFTPADDING', (0, 0), (-1, -1), 0),
            ('RIGHTPADDING', (0, 0), (-1, -1), 0),
        ])
    )

    story.append(statement_box)
    story.append(Spacer(1, 0.22 * inch))

    # ── SIGNATURE BLOCKS ──────────────────────────────────────────
    sig_w = (W - 0.4 * inch) / 3

    def sig_block(label_text, value_text):
        return Table(
            [[Paragraph(label_text.upper(), sig_label_style)],
             [Paragraph(value_text, sig_value_style)]],
            colWidths=[sig_w],
            style=TableStyle([
                ('TOPPADDING', (0, 0), (-1, -1), 6),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
                ('LEFTPADDING', (0, 0), (-1, -1), 0),
                ('RIGHTPADDING', (0, 0), (-1, -1), 0),
                ('LINEABOVE', (0, 0), (-1, 0), 1.5, SLATE_200),
            ])
        )

    sigs = Table(
        [[sig_block('Performed By', d['worker']),
          sig_block('Authorized Supervisor', '_______________________'),
          sig_block('Date', d['issued_date'])]],
        colWidths=[sig_w, sig_w, sig_w],
        style=TableStyle([
            ('TOPPADDING', (0, 0), (-1, -1), 0),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
            ('LEFTPADDING', (0, 0), (-1, -1), 0),
            ('RIGHTPADDING', (0, 0), (-1, -1), 20),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ])
    )
    story.append(sigs)
    story.append(Spacer(1, 0.2 * inch))

    # ── FOOTER ────────────────────────────────────────────────────
    story.append(HRFlowable(width=W, thickness=0.5, color=SLATE_200))
    story.append(Spacer(1, 0.08 * inch))

    footer = Table(
        [[Paragraph(f'CityServe Device Compliance Portal · GCU<br/>Certificate ID: {d["cert_id"]} · Generated {d["issued_at"]}', footer_style),
          Paragraph('NIST SP 800-88 Rev. 1<br/>Guidelines for Media Sanitization',
              style('fr', fontName='Helvetica', fontSize=7.5, textColor=SLATE_400, alignment=TA_RIGHT, leading=11))]],
        colWidths=[W / 2, W / 2],
        style=TableStyle([
            ('TOPPADDING', (0, 0), (-1, -1), 0),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
            ('LEFTPADDING', (0, 0), (-1, -1), 0),
            ('RIGHTPADDING', (0, 0), (-1, -1), 0),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ])
    )
    story.append(footer)

    doc.build(story)
    return buf.getvalue()


# ── Lambda handler ────────────────────────────────────────────────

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
    steps         = device.get('steps', [])
    steps_str     = ' > '.join(steps) if steps else 'N/A'

    # Auto-report fields
    auto_reported  = device.get('autoReported', False)
    wipe_tool      = device.get('wipeTool', 'Manual process')
    wipe_timestamp = device.get('wipeTimestamp', issued_at)
    wipe_source    = f"{wipe_tool} (auto-reported)" if auto_reported else "Manual verification"

    nist_method_descriptions = {
        'Clear':   'Clear: Overwrite (NIST SP 800-88 §2.3)',
        'Purge':   'Purge: Cryptographic Erase (NIST SP 800-88 §2.4)',
        'Destroy': 'Destroy: Physical Destruction (NIST SP 800-88 §2.5)',
    }
    nist_description = nist_method_descriptions.get(nist_method, nist_method)

    cert_data = {
        'cert_id':         cert_id,
        'issued_at':       issued_at,
        'issued_date':     issued_date,
        'device_id':       device_id,
        'make_model':      make_model,
        'serial_number':   serial_number,
        'device_type':     device_type,
        'storage_type':    storage_type,
        'nist_method':     nist_method,
        'nist_description': nist_description,
        'worker':          worker,
        'wipe_tool':       wipe_tool,
        'wipe_timestamp':  wipe_timestamp,
        'wipe_source':     wipe_source,
        'steps_str':       steps_str,
    }

    pdf_bytes = build_pdf(cert_data)

    key = f"certs/{device_id}.pdf"
    s3.put_object(
        Bucket=BUCKET_NAME,
        Key=key,
        Body=pdf_bytes,
        ContentType='application/pdf',
        ContentDisposition=f'inline; filename="CityServe-Cert-{cert_id}.pdf"',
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
