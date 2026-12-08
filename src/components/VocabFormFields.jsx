import { useMemo } from 'react';
import { AutoComplete, Flex, Form, Input } from 'antd';
import { FORM_FIELDS } from '../data/vocabSchema';

function buildFieldRows(fields) {
  const ordered = [...fields]
    .filter((f) => f && f.form)
    .sort((a, b) => (a.form.order ?? 0) - (b.form.order ?? 0));

  const rows = [];
  let halfBuffer = [];

  for (const field of ordered) {
    if (field.form.span === 'half') {
      halfBuffer.push(field);
    } else {
      if (halfBuffer.length > 0) {
        rows.push({ type: 'half', items: halfBuffer });
        halfBuffer = [];
      }
      rows.push({ type: 'full', item: field });
    }
  }

  if (halfBuffer.length > 0) {
    rows.push({ type: 'half', items: halfBuffer });
  }

  return rows;
}

function renderControl(field, topicOptions) {
  const { inputType, placeholder, rows, autoSize } = field.form;

  if (inputType === 'topic') {
    return (
      <AutoComplete
        options={topicOptions}
        placeholder={placeholder}
        allowClear
        filterOption={(inputValue, option) =>
          (option?.value ?? '').toUpperCase().indexOf((inputValue || '').toUpperCase()) !== -1
        }
      >
        <Input autoComplete="off" placeholder={placeholder} />
      </AutoComplete>
    );
  }

  if (inputType === 'textarea') {
    return (
      <Input.TextArea
        rows={rows || 2}
        autoSize={autoSize}
        autoComplete="off"
        placeholder={placeholder}
      />
    );
  }

  const isPhonetic = field.key === 'phonetic';
  return (
    <Input
      className={isPhonetic ? 'ipa-text' : undefined}
      style={isPhonetic ? { fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' } : undefined}
      placeholder={placeholder}
      autoComplete="off"
      autoFocus={field.key === 'word'}
    />
  );
}

function renderFormItem(field, topicOptions, style) {
  const rules = field.required
    ? [{ required: true, message: field.form.requiredMessage }]
    : undefined;

  return (
    <Form.Item
      key={field.key}
      name={field.key}
      label={field.form.label}
      rules={rules}
      style={style}
    >
      {renderControl(field, topicOptions)}
    </Form.Item>
  );
}

/**
 * Shared schema-driven form field renderer for AddWordModal and EditWordModal.
 */
export function VocabFormFields({ topicOptions = [], fields = FORM_FIELDS }) {
  const rows = useMemo(() => buildFieldRows(fields), [fields]);

  return (
    <>
      {rows.map((row) =>
        row.type === 'half' ? (
          <Flex
            key={`row-${row.items.map((item) => item.key).join('-')}`}
            gap={12}
            wrap="wrap"
          >
            {row.items.map((field) =>
              renderFormItem(field, topicOptions, { flex: '1 1 240px', marginBottom: 14 })
            )}
          </Flex>
        ) : (
          renderFormItem(row.item, topicOptions, { marginBottom: 14 })
        )
      )}
    </>
  );
}

export default VocabFormFields;
