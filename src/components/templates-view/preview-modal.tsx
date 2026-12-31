import { ActionIcon, Box, Group, Image, Loader, Modal, Text } from '@mantine/core';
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
    const [loadedSrc, setLoadedSrc] = useState<string>();

    useEffect(() => {
        if (opened) {
            setIndex(0);
            // Preload every canvas so switching does not wait on the network.
            for (const canvas of canvases) {
                const img = new window.Image();
                img.src = getPreviewUrl(company, filename, canvas);
            }
        }
    }, [opened, company, filename, canvases]);

    const canvas = canvases[Math.min(index, canvases.length - 1)];
    const label = canvas ? t(CANVAS_LABELS[canvas] ?? canvas) : '';
    const src = canvas ? getPreviewUrl(company, filename, canvas) : undefined;
    // Until the current canvas has loaded, show a loader instead of the
    // previous canvas image under the new label.
    const isLoading = src !== loadedSrc;

    return (
        <Modal opened={opened} onClose={onClose} title={title} size="xl" centered>
            {canvas && src && (
                <>
                    <Box className={classes.modalImageWrapper}>
                        <Image
                            key={src}
                            src={src}
                            alt={`${title} — ${label}`}
                            fit="contain"
                            className={classes.modalImage}
                            style={{ visibility: isLoading ? 'hidden' : 'visible' }}
                            onLoad={() => setLoadedSrc(src)}
                        />
                        {isLoading && <Loader className={classes.modalLoader} />}
                    </Box>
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
