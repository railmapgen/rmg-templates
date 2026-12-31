import { ActionIcon, Group, Image, Modal, Text } from '@mantine/core';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MdChevronLeft, MdChevronRight } from 'react-icons/md';
import { CANVAS_LABELS, getPreviewUrl } from './preview-utils';
import classes from './templates-grid.module.css';

interface PreviewModalProps {
    company: string;
    filename: string;
    title: string;
    canvases: string[];
    opened: boolean;
    onClose: () => void;
}

export default function PreviewModal(props: PreviewModalProps) {
    const { company, filename, title, canvases, opened, onClose } = props;
    const { t } = useTranslation();
    const [index, setIndex] = useState(0);

    useEffect(() => {
        if (opened) {
            setIndex(0);
        }
    }, [opened, company, filename]);

    const canvas = canvases[Math.min(index, canvases.length - 1)];
    const label = canvas ? t(CANVAS_LABELS[canvas] ?? canvas) : '';

    return (
        <Modal opened={opened} onClose={onClose} title={title} size="xl" centered>
            {canvas && (
                <>
                    <Image
                        src={getPreviewUrl(company, filename, canvas)}
                        alt={`${title} — ${label}`}
                        fit="contain"
                        className={classes.modalImage}
                    />
                    <Group justify="space-between" mt="sm">
                        <ActionIcon
                            variant="default"
                            aria-label={t('Previous')}
                            disabled={canvases.length < 2}
                            onClick={() => setIndex(i => (i - 1 + canvases.length) % canvases.length)}
                        >
                            <MdChevronLeft />
                        </ActionIcon>
                        <Text size="sm">
                            {label} ({index + 1}/{canvases.length})
                        </Text>
                        <ActionIcon
                            variant="default"
                            aria-label={t('Next')}
                            disabled={canvases.length < 2}
                            onClick={() => setIndex(i => (i + 1) % canvases.length)}
                        >
                            <MdChevronRight />
                        </ActionIcon>
                    </Group>
                </>
            )}
        </Modal>
    );
}
